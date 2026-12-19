import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import { Auth } from '../../../core/auth/auth';

import {
  CarreraResponse,
  EstadoCarrera,
  EstructuraService,
  ModalidadCarrera,
  SedeLocalizacionResponse,
  TipoCarrera,
  TituloTroncalResponse,
  UnidadAcademicaConeauResponse,
  UnidadAcademicaResponse,
} from '../../../core/estructura/estructura.service';

import { SubnavAcademicaComponent } from '../../academica/subnav-academica/subnav-academica.component';
import { SubnavGestionInstitucionalComponent } from '../subnav-gestion-institucional/subnav-gestion-institucional.component';

const aniosCoherentesValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const anioCreacionRaw = control.get('anioCreacion')?.value;
  const anioInicioRaw = control.get('anioInicio')?.value;
  if (anioCreacionRaw === null || anioCreacionRaw === '' || anioCreacionRaw === undefined) {
    return null;
  }
  if (anioInicioRaw === null || anioInicioRaw === '' || anioInicioRaw === undefined) {
    return null;
  }
  const anioCreacion = Number(anioCreacionRaw);
  const anioInicio = Number(anioInicioRaw);
  if (Number.isNaN(anioCreacion) || Number.isNaN(anioInicio)) {
    return null;
  }
  return anioInicio < anioCreacion ? { anioInicioAnterior: true } : null;
};

const duracionValidaValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const aniosRaw = control.get('duracionAnios')?.value;
  const mesesRaw = control.get('duracionMeses')?.value;
  if (aniosRaw === null || aniosRaw === '' || aniosRaw === undefined) {
    return null;
  }
  const anios = Number(aniosRaw);
  const meses =
    mesesRaw === null || mesesRaw === '' || mesesRaw === undefined ? 0 : Number(mesesRaw);
  if (Number.isNaN(anios) || Number.isNaN(meses)) {
    return null;
  }
  return anios === 0 && meses === 0 ? { duracionInvalida: true } : null;
};

@Component({
  selector: 'app-carreras',
  imports: [ReactiveFormsModule, SubnavAcademicaComponent, SubnavGestionInstitucionalComponent],
  templateUrl: './carreras.component.html',
  styleUrl: './carreras.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarrerasComponent implements OnInit {
  private readonly auth = inject(Auth);
  private readonly estructuraService = inject(EstructuraService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly dialogTituloTroncal = viewChild<ElementRef<HTMLDialogElement>>('dialogTituloTroncal');

  readonly esContextoEstructura = this.route.snapshot.data['contexto'] === 'ESTRUCTURA';
  readonly canManage = computed(() => this.auth.hasRole('AEA'));

  readonly tiposCarreraOpciones: ReadonlyArray<{ value: TipoCarrera; label: string }> = [
    { value: 'PREGRADO', label: 'Pregrado' },
    { value: 'TERCIARIO', label: 'Terciario' },
    { value: 'GRADO', label: 'Grado' },
    { value: 'ESPECIALIZACION', label: 'Especialización' },
    { value: 'MAESTRIA', label: 'Maestría' },
    { value: 'DOCTORADO', label: 'Doctorado' },
  ];

  readonly estadosCarreraOpciones: ReadonlyArray<{ value: EstadoCarrera; label: string }> = [
    { value: 'EN_FUNCIONAMIENTO', label: 'Carrera en funcionamiento' },
    { value: 'NUEVA', label: 'Carrera nueva (proyecto)' },
  ];

  readonly modalidadesCarreraOpciones: ReadonlyArray<{ value: ModalidadCarrera; label: string }> = [
    { value: 'PRESENCIAL', label: 'Presencial' },
    { value: 'DISTANCIA', label: 'A distancia' },
  ];

  readonly carreras = signal<CarreraResponse[]>([]);
  readonly unidadesConeau = signal<UnidadAcademicaConeauResponse[]>([]);
  readonly unidades = signal<UnidadAcademicaResponse[]>([]);
  readonly sedes = signal<SedeLocalizacionResponse[]>([]);
  readonly titulosTroncales = signal<TituloTroncalResponse[]>([]);

  readonly selectedUnidadAcademicaConeauId = signal<string>('');
  readonly sedesFiltradasPorUa = computed<SedeLocalizacionResponse[]>(() => {
    const uaConeauId = this.selectedUnidadAcademicaConeauId();
    const todas = this.sedes();
    if (!uaConeauId) {
      return todas;
    }
    return todas.filter((s) => !s.unidadAcademicaId || s.unidadAcademicaId === uaConeauId);
  });

  readonly loading = signal<boolean>(true);
  readonly submitting = signal<boolean>(false);
  readonly creatingTitulo = signal<boolean>(false);
  readonly tituloDialogError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly showForm = signal<boolean>(false);
  readonly editingId = signal<string | null>(null);
  readonly searchQuery = signal<string>('');
  readonly selectedUaFilter = signal<string>('');

  readonly form = this.fb.group(
    {
      unidadAcademicaConeauId: [''],
      unidadAcademicaId: ['', [Validators.required]],
      nombre: ['', [Validators.required, Validators.maxLength(255)]],
      sigla: ['', [Validators.maxLength(50)]],
      duracionAnios: [5 as number | null, [Validators.min(0), Validators.max(15)]],
      duracionMeses: [0 as number | null, [Validators.min(0), Validators.max(11)]],
      estado: ['EN_FUNCIONAMIENTO' as EstadoCarrera, [Validators.required]],
      tipoCarrera: ['GRADO' as TipoCarrera, [Validators.required]],
      modalidad: ['PRESENCIAL' as ModalidadCarrera, [Validators.required]],
      tituloTroncalId: [''],
      tituloIntermedio: ['', [Validators.maxLength(255)]],
      nroResolucionMinisterial: ['', [Validators.maxLength(120)]],
      anioCreacion: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
      anioInicio: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
      activo: [true],
      sedesSeleccionadas: this.fb.array<string>([]),
      // Campos complementarios retrocompatibles
      areaDisciplinaria: ['', [Validators.maxLength(150)]],
      tituloOtorgado: ['', [Validators.maxLength(255)]],
      descripcion: [''],
    },
    { validators: [aniosCoherentesValidator, duracionValidaValidator] }
  );

  readonly tituloTroncalForm = this.fb.group({
    denominacion: ['', [Validators.required, Validators.maxLength(255)]],
    codigo: ['', [Validators.maxLength(60)]],
  });

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const uaId = params.get('unidadAcademicaId');
      if (uaId) {
        this.selectedUaFilter.set(uaId);
        this.form.patchValue({ unidadAcademicaId: uaId });
      }
    });

    this.form.controls.unidadAcademicaConeauId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((uaConeauId) => {
        const normalizado = uaConeauId || '';
        if (this.selectedUnidadAcademicaConeauId() !== normalizado) {
          this.selectedUnidadAcademicaConeauId.set(normalizado);
          this.limpiarSedesInvalidas();
        }
      });

    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.estructuraService
      .listarUnidadesAcademicasConeau(undefined, false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (uasConeau) => {
          this.unidadesConeau.set(uasConeau);
          if (uasConeau.length > 0 && !this.form.value.unidadAcademicaConeauId && !this.editingId()) {
            this.onUnidadAcademicaConeauChange(uasConeau[0].id);
          }
        },
        error: (err) => console.error('Error al listar unidades académicas CONEAU:', err),
      });

    this.estructuraService
      .listarUnidadesAcademicas()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (uas) => {
          this.unidades.set(uas);
          if (uas.length > 0 && !this.form.value.unidadAcademicaId) {
            this.form.patchValue({ unidadAcademicaId: uas[0].id });
          }
        },
        error: (err) => console.error('Error al listar escuelas:', err),
      });

    this.estructuraService
      .listarTitulosTroncales(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (titulos) => this.titulosTroncales.set(titulos),
        error: (err) => console.error('Error al listar títulos troncales:', err),
      });

    this.estructuraService
      .listarSedes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sedesList) => {
          this.sedes.set(sedesList);
          this.limpiarSedesInvalidas();
          const disponibles = this.sedesFiltradasPorUa();
          if (disponibles.length > 0 && this.sedesSeleccionadasArray.length === 0 && !this.editingId()) {
            this.toggleSedeSeleccionada(disponibles[0].id, true);
          }
        },
        error: (err) => console.error('Error al listar sedes:', err),
      });

    this.estructuraService
      .listarCarreras()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (items) => this.carreras.set(items),
        error: (err) => {
          console.error('Error al listar carreras:', err);
          this.errorMessage.set('No se pudo cargar el listado de carreras.');
        },
      });
  }

  onUnidadAcademicaConeauChange(uaConeauId: string): void {
    const valor = uaConeauId || '';
    this.form.controls.unidadAcademicaConeauId.setValue(valor, { emitEvent: false });
    this.selectedUnidadAcademicaConeauId.set(valor);
    this.limpiarSedesInvalidas();
  }

  onUnidadAcademicaConeauSelect(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.onUnidadAcademicaConeauChange(select.value);
  }

  private limpiarSedesInvalidas(): void {
    const validIds = new Set(this.sedesFiltradasPorUa().map((s) => s.id));
    const arr = this.sedesSeleccionadasArray;
    for (let i = arr.length - 1; i >= 0; i--) {
      if (!validIds.has(arr.at(i).value)) {
        arr.removeAt(i);
      }
    }
  }

  get sedesSeleccionadasArray(): FormArray {
    return this.form.get('sedesSeleccionadas') as FormArray;
  }

  isSedeSelected(sedeId: string): boolean {
    return this.sedesSeleccionadasArray.value.includes(sedeId);
  }

  onSedeCheckboxChange(event: Event, sedeId: string): void {
    const input = event.target as HTMLInputElement;
    this.toggleSedeSeleccionada(sedeId, input.checked);
  }

  private toggleSedeSeleccionada(sedeId: string, checked: boolean): void {
    const arr = this.sedesSeleccionadasArray;
    if (checked) {
      if (!arr.value.includes(sedeId)) {
        arr.push(new FormControl(sedeId));
      }
    } else {
      const idx = arr.value.indexOf(sedeId);
      if (idx !== -1) {
        arr.removeAt(idx);
      }
    }
  }

  abrirDialogTituloTroncal(): void {
    this.tituloDialogError.set(null);
    this.tituloTroncalForm.reset({ denominacion: '', codigo: '' });
    const dialog = this.dialogTituloTroncal()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  cerrarDialogTituloTroncal(): void {
    const dialog = this.dialogTituloTroncal()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
  }

  onDialogTituloClose(): void {
    this.tituloDialogError.set(null);
    this.tituloTroncalForm.reset({ denominacion: '', codigo: '' });
  }

  guardarTituloTroncal(): void {
    if (this.tituloTroncalForm.invalid) {
      this.tituloTroncalForm.markAllAsTouched();
      return;
    }
    const raw = this.tituloTroncalForm.getRawValue();
    const denominacion = raw.denominacion?.trim() || '';
    if (!denominacion) {
      this.tituloDialogError.set('La denominación del título troncal es obligatoria.');
      return;
    }

    this.creatingTitulo.set(true);
    this.tituloDialogError.set(null);
    this.estructuraService
      .crearTituloTroncal({
        denominacion,
        codigo: raw.codigo?.trim() || undefined,
      })
      .pipe(
        finalize(() => this.creatingTitulo.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (creado) => {
          this.titulosTroncales.update((list) =>
            [...list, creado].sort((a, b) => a.denominacion.localeCompare(b.denominacion))
          );
          this.form.controls.tituloTroncalId.setValue(creado.id);
          this.successMessage.set(`Título troncal "${creado.denominacion}" agregado al catálogo.`);
          this.cerrarDialogTituloTroncal();
        },
        error: (err) => {
          console.error('Error al crear título troncal:', err);
          this.tituloDialogError.set(
            err.error?.error || 'No se pudo agregar el título troncal al catálogo.'
          );
        },
      });
  }

  toggleForm(): void {
    if (this.showForm()) {
      this.cancelarFormulario();
    } else {
      this.editingId.set(null);
      this.resetFormToDefault();
      this.showForm.set(true);
      this.errorMessage.set(null);
      this.successMessage.set(null);
    }
  }

  iniciarEdicion(carrera: CarreraResponse): void {
    this.editingId.set(carrera.id);
    this.showForm.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const uaConeauId = carrera.unidadAcademicaConeauId || '';
    this.selectedUnidadAcademicaConeauId.set(uaConeauId);

    const arr = this.sedesSeleccionadasArray;
    while (arr.length > 0) {
      arr.removeAt(0);
    }
    if (carrera.sedesIds) {
      carrera.sedesIds.forEach((sid) => arr.push(new FormControl(sid)));
    }

    const tipoCarreraNormalizado = this.normalizarTipoCarrera(carrera.tipoCarrera || carrera.nivel);

    this.form.patchValue(
      {
        unidadAcademicaConeauId: uaConeauId,
        unidadAcademicaId: carrera.unidadAcademicaId,
        nombre: carrera.nombre,
        sigla: carrera.sigla || '',
        duracionAnios: carrera.duracionAnios ?? 5,
        duracionMeses: carrera.duracionMeses ?? 0,
        estado: carrera.estado,
        tipoCarrera: tipoCarreraNormalizado,
        modalidad: carrera.modalidad,
        tituloTroncalId: carrera.tituloTroncalId || '',
        tituloIntermedio: carrera.tituloIntermedio || '',
        nroResolucionMinisterial: carrera.nroResolucionMinisterial || '',
        anioCreacion: carrera.anioCreacion ?? null,
        anioInicio: carrera.anioInicio ?? null,
        activo: carrera.activo,
        areaDisciplinaria:
          carrera.areaDisciplinaria && carrera.areaDisciplinaria !== 'Sin especificar'
            ? carrera.areaDisciplinaria
            : '',
        tituloOtorgado: carrera.tituloOtorgado || '',
        descripcion: carrera.descripcion || '',
      },
      { emitEvent: false }
    );
    this.limpiarSedesInvalidas();
  }

  cancelarFormulario(): void {
    this.editingId.set(null);
    this.showForm.set(false);
    this.resetFormToDefault();
    this.errorMessage.set(null);
  }

  private resetFormToDefault(): void {
    const arr = this.sedesSeleccionadasArray;
    while (arr.length > 0) {
      arr.removeAt(0);
    }
    const defaultUaConeau = this.unidadesConeau()[0]?.id || '';
    this.selectedUnidadAcademicaConeauId.set(defaultUaConeau);

    this.form.reset(
      {
        unidadAcademicaConeauId: defaultUaConeau,
        unidadAcademicaId: this.unidades()[0]?.id || '',
        nombre: '',
        sigla: '',
        duracionAnios: 5,
        duracionMeses: 0,
        estado: 'EN_FUNCIONAMIENTO',
        tipoCarrera: 'GRADO',
        modalidad: 'PRESENCIAL',
        tituloTroncalId: '',
        tituloIntermedio: '',
        nroResolucionMinisterial: '',
        anioCreacion: null,
        anioInicio: null,
        activo: true,
        sedesSeleccionadas: [],
        areaDisciplinaria: '',
        tituloOtorgado: '',
        descripcion: '',
      },
      { emitEvent: false }
    );

    const disponibles = this.sedesFiltradasPorUa();
    if (disponibles.length > 0) {
      this.toggleSedeSeleccionada(disponibles[0].id, true);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const val = this.form.getRawValue();
    const sedesIds = (val.sedesSeleccionadas || []) as string[];
    const editId = this.editingId();
    const toOptionalNumber = (v: number | string | null | undefined): number | undefined => {
      if (v === null || v === undefined || v === '') {
        return undefined;
      }
      const n = Number(v);
      return Number.isNaN(n) ? undefined : n;
    };

    const payloadComun = {
      unidadAcademicaConeauId: val.unidadAcademicaConeauId || undefined,
      nombre: val.nombre!.trim(),
      sigla: val.sigla?.trim() || undefined,
      descripcion: val.descripcion?.trim() || undefined,
      tipoCarrera: val.tipoCarrera || 'GRADO',
      areaDisciplinaria: val.areaDisciplinaria?.trim() || undefined,
      modalidad: val.modalidad!,
      estado: val.estado!,
      tituloOtorgado: val.tituloOtorgado?.trim() || undefined,
      tituloTroncalId: val.tituloTroncalId || undefined,
      tituloIntermedio: val.tituloIntermedio?.trim() || undefined,
      nroResolucionMinisterial: val.nroResolucionMinisterial?.trim() || undefined,
      duracionAnios: toOptionalNumber(val.duracionAnios),
      duracionMeses: toOptionalNumber(val.duracionMeses) ?? 0,
      anioCreacion: toOptionalNumber(val.anioCreacion),
      anioInicio: toOptionalNumber(val.anioInicio),
      sedesIds,
    };

    if (editId) {
      this.estructuraService
        .actualizarCarrera(editId, {
          ...payloadComun,
          activo: val.activo ?? true,
        })
        .pipe(
          finalize(() => this.submitting.set(false)),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe({
          next: (actualizada) => {
            this.carreras.update((list) =>
              list.map((item) => (item.id === actualizada.id ? actualizada : item))
            );
            this.successMessage.set(`Carrera "${actualizada.nombre}" actualizada exitosamente.`);
            this.cancelarFormulario();
          },
          error: (err) => {
            console.error('Error al actualizar carrera:', err);
            const msg = err.error?.error || 'No se pudo actualizar la carrera. Intente nuevamente.';
            this.errorMessage.set(msg);
          },
        });
    } else {
      this.estructuraService
        .crearCarrera({
          ...payloadComun,
          unidadAcademicaId: val.unidadAcademicaId!,
        })
        .pipe(
          finalize(() => this.submitting.set(false)),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe({
          next: (nueva) => {
            this.carreras.update((list) => [...list, nueva]);
            this.successMessage.set(`Carrera "${nueva.nombre}" registrada exitosamente.`);
            this.cancelarFormulario();
          },
          error: (err) => {
            console.error('Error al registrar carrera:', err);
            const msg = err.error?.error || 'No se pudo registrar la carrera. Intente nuevamente.';
            this.errorMessage.set(msg);
          },
        });
    }
  }

  cambiarEstado(carrera: CarreraResponse): void {
    const nuevoEstado = !carrera.activo;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.estructuraService
      .cambiarEstadoCarrera(carrera.id, nuevoEstado)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (actualizada) => {
          this.carreras.update((list) =>
            list.map((item) => (item.id === actualizada.id ? actualizada : item))
          );
          this.successMessage.set(
            `Estado de "${actualizada.nombre}" actualizado a ${actualizada.activo ? 'Activa' : 'Inactiva'}.`
          );
        },
        error: (err) => {
          console.error('Error al cambiar estado:', err);
          this.errorMessage.set(err.error?.error || 'No se pudo cambiar el estado de la carrera.');
        },
      });
  }

  eliminar(carrera: CarreraResponse): void {
    if (!confirm(`¿Está seguro de eliminar la carrera "${carrera.nombre}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.estructuraService
      .eliminarCarrera(carrera.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.carreras.update((list) => list.filter((item) => item.id !== carrera.id));
          this.successMessage.set(`Carrera "${carrera.nombre}" eliminada exitosamente.`);
          if (this.editingId() === carrera.id) {
            this.cancelarFormulario();
          }
        },
        error: (err) => {
          console.error('Error al eliminar carrera:', err);
          this.errorMessage.set(err.error?.error || 'No se pudo eliminar la carrera.');
        },
      });
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  onFilterUaChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedUaFilter.set(select.value);
  }

  onFilterUa(event: Event): void {
    this.onFilterUaChange(event);
  }

  toggleSede(sedeId: string): void {
    const isSelected = this.isSedeSelected(sedeId);
    this.toggleSedeSeleccionada(sedeId, !isSelected);
  }

  formatearModalidad(modalidad: string): string {
    const opt = this.modalidadesCarreraOpciones.find((o) => o.value === modalidad);
    return opt ? opt.label : 'A distancia';
  }

  formatearTipoCarrera(tipo: string | undefined): string {
    const opt = this.tiposCarreraOpciones.find((o) => o.value === tipo);
    return opt ? opt.label : 'Grado';
  }

  formatearEstadoCarrera(estado: string): string {
    const opt = this.estadosCarreraOpciones.find((o) => o.value === estado);
    return opt ? opt.label : estado;
  }

  filteredCarreras(): CarreraResponse[] {
    const q = this.searchQuery().toLowerCase().trim();
    const uaFilter = this.selectedUaFilter();

    return this.carreras().filter((c) => {
      if (uaFilter && c.unidadAcademicaId !== uaFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const nom = c.nombre.toLowerCase();
      const sig = (c.sigla || '').toLowerCase();
      const area = (c.areaDisciplinaria || '').toLowerCase();
      const titulo = (c.tituloOtorgado || c.tituloTroncalNombre || '').toLowerCase();
      const res = (c.nroResolucionMinisterial || '').toLowerCase();
      return nom.includes(q) || sig.includes(q) || area.includes(q) || titulo.includes(q) || res.includes(q);
    });
  }

  getNombreUnidad(uaId: string): string {
    const ua = this.unidades().find((u) => u.id === uaId);
    return ua ? ua.nombre : 'Escuela';
  }

  getNombreUnidadConeau(uaConeauId: string | undefined, fallback?: string): string {
    if (fallback) {
      return fallback;
    }
    if (!uaConeauId) {
      return '-';
    }
    const ua = this.unidadesConeau().find((u) => u.id === uaConeauId);
    return ua ? ua.denominacion : '-';
  }

  getNombreSede(sedeId: string): string {
    const sede = this.sedes().find((s) => s.id === sedeId);
    return sede ? sede.nombre : 'Sede';
  }

  isFieldInvalid(control: FormControl | null): boolean {
    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  private normalizarTipoCarrera(raw: string | undefined): TipoCarrera {
    const valid = this.tiposCarreraOpciones.map((o) => o.value);
    const upper = (raw || 'GRADO').toUpperCase() as TipoCarrera;
    return valid.includes(upper) ? upper : 'GRADO';
  }
}
