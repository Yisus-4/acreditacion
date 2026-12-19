import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../../core/auth/auth';
import { DepartamentoAcademico } from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import {
  ActualizacionDocenteGt009,
  ActualizacionDocenteService,
  GuardarActualizacionDocenteGt009Request,
  TipoActividadGt009,
  TIPOS_ACTIVIDAD_GT009,
} from '../../../core/institucion/actualizacion-docente.service';
import { SubnavInstitucionComponent } from '../subnav-institucion/subnav-institucion.component';

@Component({
  selector: 'app-actualizacion-docente',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SubnavInstitucionComponent],
  template: `
    <div class="gt009-layout" [class.gt009-layout--embedded]="embedded()">
      @if (!embedded()) {
        <app-subnav-institucion seccionActual="Actualización y perfeccionamiento docente (GT-009)"></app-subnav-institucion>
      }

      <header class="gt009-header">
        <div>
          <h2 class="gt009-title">Actualización y perfeccionamiento docente (GT-009)</h2>
          <p class="gt009-subtitle">
            Registro institucional de posgrados, cursos, talleres, congresos y estancias orientadas al fortalecimiento del cuerpo académico.
          </p>
        </div>
        @if (puedeEditar()) {
          <button type="button" class="btn-pri" (click)="abrirModal()">+ Nueva actividad</button>
        }
      </header>

      @if (errorMessage()) {
        <div class="alert-banner error" role="alert">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn-close-alert" (click)="errorMessage.set(null)" aria-label="Cerrar error">✕</button>
        </div>
      }
      @if (successMessage()) {
        <div class="alert-banner success" role="status">
          <span>{{ successMessage() }}</span>
          <button type="button" class="btn-close-alert" (click)="successMessage.set(null)" aria-label="Cerrar aviso">✕</button>
        </div>
      }

      <div class="toolbar">
        <input
          type="search"
          aria-label="Buscar actividad"
          placeholder="Buscar por denominación, organizador, resolución o destinatarios..."
          [ngModel]="filtroTexto()"
          (ngModelChange)="filtroTexto.set($event)"
          (keyup.enter)="cargarRegistros()"
        />
        <select
          aria-label="Filtrar por tipo de actividad"
          [ngModel]="filtroTipo()"
          (ngModelChange)="onFiltroTipoChange($event)"
        >
          <option value="">Todos los tipos</option>
          @for (t of tiposActividad; track t.value) {
            <option [value]="t.value">{{ t.label }}</option>
          }
        </select>
        <input
          type="number"
          class="input-anio"
          aria-label="Filtrar por año"
          placeholder="Año"
          min="1950"
          max="2100"
          [ngModel]="filtroAnio()"
          (ngModelChange)="filtroAnio.set($event)"
          (keyup.enter)="cargarRegistros()"
        />
        <button type="button" class="btn-sec" (click)="cargarRegistros()">Filtrar</button>
        <button type="button" class="btn-sec" (click)="limpiarFiltros()">Limpiar</button>
      </div>

      <div class="stats-row">
        <span>{{ registros().length }} {{ registros().length === 1 ? 'registro' : 'registros' }}</span>
        <span class="dot">•</span>
        <span>{{ activosCount() }} activos</span>
      </div>

      @if (loading()) {
        <div class="empty-box">Cargando actividades de actualización docente...</div>
      } @else {
        <div class="tabla-wrap">
          <table class="tabla">
            <thead>
              <tr>
                <th>Denominación</th>
                <th>Tipo</th>
                <th>Año</th>
                <th>Carga (h)</th>
                <th>Organizadora / Departamento</th>
                <th>Resolución</th>
                <th>Docentes</th>
                <th>Estado</th>
                @if (puedeEditar()) {
                  <th>Acciones</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (item of registros(); track item.id) {
                <tr [class.row-inactiva]="!item.activo">
                  <td>
                    <strong>{{ item.denominacion }}</strong>
                    @if (item.destinatarios) {
                      <div class="subcell">{{ item.destinatarios }}</div>
                    }
                  </td>
                  <td><span class="chip-tipo">{{ etiquetaTipo(item.tipoActividad) }}</span></td>
                  <td>{{ item.anio }}</td>
                  <td>{{ item.cargaHoraria ?? '—' }}</td>
                  <td>
                    <div>{{ item.institucionOrganizadora || '—' }}</div>
                    @if (item.departamentoAcademicoNombre) {
                      <div class="subcell">{{ item.departamentoAcademicoNombre }}</div>
                    }
                  </td>
                  <td>{{ item.resolucionAprobacion || '—' }}</td>
                  <td>{{ item.cantidadDocentesParticipantes ?? '—' }}</td>
                  <td>
                    <span class="badge-estado" [class.badge-activo]="item.activo" [class.badge-inactivo]="!item.activo">
                      {{ item.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  @if (puedeEditar()) {
                    <td class="acciones">
                      <button type="button" class="btn-sec" (click)="abrirModal(item)">Editar</button>
                      <button
                        type="button"
                        [class]="item.activo ? 'btn-danger' : 'btn-restore'"
                        (click)="alternarEstado(item)"
                      >
                        {{ item.activo ? 'Desactivar' : 'Activar' }}
                      </button>
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="puedeEditar() ? 9 : 8" class="empty">
                    Sin actividades de actualización y perfeccionamiento docente registradas.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <dialog
        #modalDialog
        class="gt009-dialog"
        aria-labelledby="modal-gt009-title"
        (cancel)="cerrarModal()"
        (click)="onBackdropClick($event)"
      >
        <div class="dialog-inner">
          <div class="dialog-header">
            <h3 id="modal-gt009-title">
              {{ editingId() ? 'Editar actividad GT-009' : 'Nueva actividad GT-009' }}
            </h3>
            <button type="button" class="btn-close-dialog" (click)="cerrarModal()" aria-label="Cerrar diálogo">✕</button>
          </div>

          <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
            <label>
              Denominación *
              <input type="text" formControlName="denominacion" required maxlength="255" />
            </label>

            <div class="grid2">
              <label>
                Tipo de actividad *
                <select formControlName="tipoActividad" required>
                  @for (t of tiposActividad; track t.value) {
                    <option [value]="t.value">{{ t.label }}</option>
                  }
                </select>
              </label>
              <label>
                Año *
                <input type="number" formControlName="anio" required min="1950" max="2100" />
              </label>
            </div>

            <div class="grid3">
              <label>
                Fecha de inicio
                <input type="date" formControlName="fechaInicio" />
              </label>
              <label>
                Fecha de fin
                <input type="date" formControlName="fechaFin" />
              </label>
              <label>
                Carga horaria (h)
                <input type="number" formControlName="cargaHoraria" min="0" />
              </label>
            </div>

            <div class="grid2">
              <label>
                Institución organizadora
                <input type="text" formControlName="institucionOrganizadora" maxlength="255" />
              </label>
              <label>
                Departamento académico
                <select formControlName="departamentoAcademicoId">
                  <option value="">— Sin departamento específico —</option>
                  @for (d of departamentos(); track d.id) {
                    <option [value]="d.id">{{ d.denominacion }}</option>
                  }
                </select>
              </label>
            </div>

            <div class="grid2">
              <label>
                Resolución de aprobación
                <input type="text" formControlName="resolucionAprobacion" maxlength="150" placeholder="Ej. RCS 045/2026" />
              </label>
              <label>
                Cantidad de docentes participantes
                <input type="number" formControlName="cantidadDocentesParticipantes" min="0" />
              </label>
            </div>

            <label>
              Destinatarios
              <textarea formControlName="destinatarios" rows="2"></textarea>
            </label>

            <label>
              Objetivos
              <textarea formControlName="objetivos" rows="2"></textarea>
            </label>

            <label>
              Observaciones
              <textarea formControlName="observaciones" rows="2"></textarea>
            </label>

            @if (formError()) {
              <div class="alert-banner error" role="alert">{{ formError() }}</div>
            }

            <div class="dialog-actions">
              <button type="button" class="btn-sec" (click)="cerrarModal()">Cancelar</button>
              <button type="submit" class="btn-pri" [disabled]="form.invalid || saving()">
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  `,
  styles: [`
    .gt009-layout { max-width: 1200px; margin: 0 auto; padding: 24px; }
    .gt009-layout--embedded { max-width: none; margin: 0; padding: 0; }
    .gt009-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
    .gt009-title { margin: 0; font-size: 20px; color: #1f2937; }
    .gt009-subtitle { margin: 4px 0 0; font-size: 13.5px; color: #6b7280; }
    .toolbar { display: flex; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
    .toolbar input[type='search'] { flex: 1 1 280px; }
    .toolbar .input-anio { width: 100px; }
    .stats-row { display: flex; gap: 8px; align-items: center; font-size: 12.5px; color: #6b7280; margin-bottom: 12px; }
    .dot { opacity: 0.5; }
    .tabla-wrap { overflow-x: auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; }
    .tabla { width: 100%; border-collapse: collapse; min-width: 900px; }
    .tabla th, .tabla td { padding: 10px 12px; border-bottom: 1px solid #f3f4f6; text-align: left; font-size: 13.5px; vertical-align: top; }
    .tabla th { background: #f9fafb; font-weight: 600; color: #374151; }
    .row-inactiva td { opacity: 0.68; }
    .subcell { font-size: 12px; color: #6b7280; margin-top: 2px; }
    .chip-tipo { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; background: #f3e8ee; color: #6b2442; }
    .badge-estado { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .badge-activo { background: #dcfce7; color: #166534; }
    .badge-inactivo { background: #f3f4f6; color: #4b5563; }
    .acciones { display: flex; gap: 6px; white-space: nowrap; }
    .btn-pri { background: #6b2442; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-pri:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-sec { background: #f3f4f6; color: #1f2937; border: 1px solid #d1d5db; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 500; }
    .btn-danger { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 6px 10px; border-radius: 6px; cursor: pointer; }
    .btn-restore { background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 6px 10px; border-radius: 6px; cursor: pointer; }
    .empty, .empty-box { text-align: center; padding: 28px; color: #6b7280; }
    .empty-box { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; }
    .alert-banner { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 6px; margin-bottom: 12px; font-size: 13.5px; }
    .alert-banner.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .alert-banner.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .btn-close-alert, .btn-close-dialog { background: transparent; border: none; cursor: pointer; font-size: 16px; color: inherit; padding: 2px 6px; }
    .gt009-dialog { border: none; border-radius: 10px; padding: 0; width: min(680px, 92vw); max-height: 90vh; box-shadow: 0 20px 35px rgba(0, 0, 0, 0.25); }
    .gt009-dialog:modal { overscroll-behavior: contain; }
    .gt009-dialog::backdrop { background: rgba(17, 24, 39, 0.5); overflow: hidden; overscroll-behavior: contain; }
    .dialog-inner { padding: 20px; max-height: 90vh; overflow-y: auto; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .dialog-header h3 { margin: 0; font-size: 18px; color: #1f2937; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 10px; }
    input, select, textarea { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-weight: 400; font-size: 13.5px; font-family: inherit; }
    input:user-invalid, select:user-invalid, textarea:user-invalid { border-color: #dc2626; background: #fef2f2; }
    .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActualizacionDocenteComponent implements OnInit {
  private readonly service = inject(ActualizacionDocenteService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly embedded = input<boolean>(false);

  private readonly modalDialog = viewChild<ElementRef<HTMLDialogElement>>('modalDialog');

  readonly tiposActividad = TIPOS_ACTIVIDAD_GT009;
  readonly registros = signal<ActualizacionDocenteGt009[]>([]);
  readonly departamentos = signal<DepartamentoAcademico[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);

  readonly filtroTexto = signal('');
  readonly filtroTipo = signal('');
  readonly filtroAnio = signal<string | number | null>('');

  readonly puedeEditar = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')
  );
  readonly activosCount = computed(() => this.registros().filter((r) => r.activo).length);

  readonly form = this.fb.group({
    denominacion: ['', [Validators.required, Validators.maxLength(255)]],
    tipoActividad: ['CURSO' as TipoActividadGt009, Validators.required],
    anio: [new Date().getFullYear(), [Validators.required, Validators.min(1950), Validators.max(2100)]],
    fechaInicio: [''],
    fechaFin: [''],
    cargaHoraria: [null as number | null, Validators.min(0)],
    institucionOrganizadora: ['', Validators.maxLength(255)],
    departamentoAcademicoId: [''],
    resolucionAprobacion: ['', Validators.maxLength(150)],
    cantidadDocentesParticipantes: [null as number | null, Validators.min(0)],
    destinatarios: [''],
    objetivos: [''],
    observaciones: [''],
  });

  ngOnInit(): void {
    this.cargarRegistros();
    this.cargarDepartamentos();
  }

  etiquetaTipo(tipo: string): string {
    return this.tiposActividad.find((t) => t.value === tipo)?.label ?? tipo;
  }

  onFiltroTipoChange(value: string): void {
    this.filtroTipo.set(value);
    this.cargarRegistros();
  }

  limpiarFiltros(): void {
    this.filtroTexto.set('');
    this.filtroTipo.set('');
    this.filtroAnio.set('');
    this.cargarRegistros();
  }

  cargarRegistros(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.service
      .listar({
        anio: this.filtroAnio(),
        tipo: this.filtroTipo(),
        q: this.filtroTexto(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.registros.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set('Error al cargar actividades GT-009: ' + (err.error?.error || err.message));
          this.loading.set(false);
        },
      });
  }

  private cargarDepartamentos(): void {
    this.parametrosService
      .listarDepartamentos(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.departamentos.set(list),
        error: () => this.departamentos.set([]),
      });
  }

  abrirModal(item?: ActualizacionDocenteGt009): void {
    this.formError.set(null);
    this.editingId.set(item?.id ?? null);
    this.form.reset({
      denominacion: item?.denominacion ?? '',
      tipoActividad: item?.tipoActividad ?? 'CURSO',
      anio: item?.anio ?? new Date().getFullYear(),
      fechaInicio: item?.fechaInicio ?? '',
      fechaFin: item?.fechaFin ?? '',
      cargaHoraria: item?.cargaHoraria ?? null,
      institucionOrganizadora: item?.institucionOrganizadora ?? '',
      departamentoAcademicoId: item?.departamentoAcademicoId ?? '',
      resolucionAprobacion: item?.resolucionAprobacion ?? '',
      cantidadDocentesParticipantes: item?.cantidadDocentesParticipantes ?? null,
      destinatarios: item?.destinatarios ?? '',
      objetivos: item?.objetivos ?? '',
      observaciones: item?.observaciones ?? '',
    });
    const dialog = this.modalDialog()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  cerrarModal(): void {
    const dialog = this.modalDialog()?.nativeElement;
    if (dialog && dialog.open) {
      dialog.close();
    }
    this.editingId.set(null);
    this.formError.set(null);
  }

  onBackdropClick(event: MouseEvent): void {
    const dialog = this.modalDialog()?.nativeElement;
    if (dialog && event.target === dialog) {
      this.cerrarModal();
    }
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const req: GuardarActualizacionDocenteGt009Request = {
      denominacion: (v.denominacion ?? '').trim(),
      tipoActividad: (v.tipoActividad ?? 'CURSO') as TipoActividadGt009,
      anio: Number(v.anio),
      fechaInicio: v.fechaInicio || null,
      fechaFin: v.fechaFin || null,
      cargaHoraria: v.cargaHoraria !== null && v.cargaHoraria !== undefined ? Number(v.cargaHoraria) : null,
      institucionOrganizadora: v.institucionOrganizadora || null,
      departamentoAcademicoId: v.departamentoAcademicoId || null,
      resolucionAprobacion: v.resolucionAprobacion || null,
      cantidadDocentesParticipantes:
        v.cantidadDocentesParticipantes !== null && v.cantidadDocentesParticipantes !== undefined
          ? Number(v.cantidadDocentesParticipantes)
          : null,
      destinatarios: v.destinatarios || null,
      objetivos: v.objetivos || null,
      observaciones: v.observaciones || null,
    };

    this.saving.set(true);
    this.formError.set(null);
    const id = this.editingId();
    const obs = id ? this.service.actualizar(id, req) : this.service.crear(req);
    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.cerrarModal();
        this.successMessage.set(id ? 'Actividad actualizada correctamente.' : 'Actividad registrada correctamente.');
        this.cargarRegistros();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err.error?.error || err.error?.message || 'Error al guardar la actividad.');
      },
    });
  }

  alternarEstado(item: ActualizacionDocenteGt009): void {
    const nuevoEstado = !item.activo;
    this.service
      .cambiarEstado(item.id, nuevoEstado)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set(
            nuevoEstado
              ? `Actividad "${item.denominacion}" reactivada.`
              : `Actividad "${item.denominacion}" desactivada.`
          );
          this.cargarRegistros();
        },
        error: (err) => {
          this.errorMessage.set(err.error?.error || err.error?.message || 'Error al cambiar el estado.');
        },
      });
  }
}
