import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { SubnavAutoevaluacionComponent } from '../subnav-autoevaluacion/subnav-autoevaluacion.component';
import { AutoevaluacionService } from '../../../core/autoevaluacion/autoevaluacion.service';
import { PlanEstudioService } from '../../../core/planes-estudio/plan-estudio.service';
import {
  ActividadCurricularPlan,
  ActualizarAsignaturaRequest,
  CrearAsignaturaRequest,
  PlanEstudioFt001,
} from '../../../core/planes-estudio/plan-estudio.models';
import { ProgramaAnaliticoService } from '../../../core/programas-analiticos/programa-analitico.service';
import { DocenteDisponibleDto, ProgramaAnaliticoAsignatura } from '../../../core/programas-analiticos/programa-analitico.models';
import { Auth } from '../../../core/auth/auth';
import { EstructuraService } from '../../../core/estructura/estructura.service';
import { CarreraResponse } from '../../../core/estructura/estructura.types';
import { AutoevaluacionContextService } from '../../../core/autoevaluacion/autoevaluacion-context.service';
import { NotificationState } from '../../../core/autoevaluacion/notification-state.helper';
import { ActividadEstandarModalComponent } from './actividad-estandar-modal.component';
import { PlanCumplimientoEstandarPanelComponent } from './plan-cumplimiento-estandar-panel.component';

export type ActividadCurricularTipo =
  | 'GT_007A'
  | 'GT_001'
  | 'PLAN_FT001'
  | 'PROGRAMAS_84'
  | 'FT_003'
  | 'GT_006';

export interface OpcionCarreraPlan {
  key: string;
  carreraId: string;
  carreraNombre: string;
  procesoId: string | null;
  planId: string | null;
  label: string;
  plan: PlanEstudioFt001 | null;
}

@Component({
  selector: 'app-estructura-curricular',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    SubnavAutoevaluacionComponent,
    ActividadEstandarModalComponent,
    PlanCumplimientoEstandarPanelComponent,
  ],
  templateUrl: './estructura-curricular.component.html',
  styleUrls: ['../infraestructura/infraestructura.component.scss', './estructura-curricular.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstructuraCurricularComponent implements OnInit {
  private readonly planService = inject(PlanEstudioService);
  private readonly programaService = inject(ProgramaAnaliticoService);
  private readonly estructuraService = inject(EstructuraService);
  private readonly autoevalService = inject(AutoevaluacionService);
  readonly contextService = inject(AutoevaluacionContextService);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly notif = new NotificationState();

  readonly carreras = signal<CarreraResponse[]>([]);
  readonly carreraSeleccionadaId = signal<string>('');
  readonly planes = signal<PlanEstudioFt001[]>([]);
  readonly planActivo = signal<PlanEstudioFt001 | null>(null);
  readonly asignaturas = signal<ActividadCurricularPlan[]>([]);
  readonly programas = signal<ProgramaAnaliticoAsignatura[]>([]);

  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  // Navegación de Actividades
  readonly actividadSeleccionada = signal<ActividadCurricularTipo | null>(null);
  readonly procesoId = signal<string | null>(null);
  readonly filtroActividadesTexto = signal<string>('');

  // Filtros de asignaturas
  readonly filtroAnio = signal<string>('TODOS');
  readonly filtroCiclo = signal<string>('TODOS');
  readonly searchQuery = signal<string>('');

  // Modal Subir Programa Analítico
  readonly modalSubirAbierto = signal<boolean>(false);
  readonly asignaturaSeleccionada = signal<ActividadCurricularPlan | null>(null);
  readonly archivoSeleccionado = signal<File | null>(null);
  readonly subiendo = signal<boolean>(false);

  // Formulario de edición rápida de FT-001
  readonly mostrarEditorPlan = signal<boolean>(false);
  readonly guardandoPlan = signal<boolean>(false);
  readonly inicializandoPlan = signal<boolean>(false);

  // Filtro unificado de Carreras Convocadas + Plan de Estudio
  readonly opcionesCarreraPlan = signal<OpcionCarreraPlan[]>([]);
  readonly selectedCarreraPlanKey = signal<string>('');
  readonly copiandoPlanesMaestros = signal<boolean>(false);
  readonly actividad83Completada = signal<boolean>(false);
  readonly resumenCompletitudPorOpcion = signal<Record<string, { completa83: boolean; completa84: boolean }>>({});
  private readonly procesosSincronizados = new Set<string>();

  // Docentes designados para Programas Analíticos (8.4) y Estándar (8.3)
  readonly docentesDisponibles = signal<DocenteDisponibleDto[]>([]);
  readonly designandoDocenteId = signal<string | null>(null);
  readonly designandoResponsableId = signal<string | null>(null);
  readonly modalFichaActividadId = signal<string | null>(null);
  readonly cumplimientoRefreshTick = signal<number>(0);
  readonly puedeDesignarDocente = computed(() =>
    this.auth.hasAnyRole(
      'AEA',
      'DIRECTOR_CARRERA',
      'DIRECTOR_ESCUELA',
      'COMISION_AUTOEVALUACION'
    )
  );

  readonly formPlan = this.fb.group({
    nombrePlan: [''],
    codigoResolucion: ['', [Validators.required]],
    anioAprobacion: [2024],
    duracionAnios: [5],
    horasTotales: [3650],
    horasPresenciales: [3650],
    horasNoPresenciales: [0],
    estructuraSintetica: [''],
    instanciaFinalGraduacion: [''],
    otraInformacion: [''],
  });

  readonly formSubida = this.fb.group({
    resolucionAprobacion: ['', [Validators.required]],
    vigenciaDesde: [2024, [Validators.required]],
    vigenciaHasta: [null as number | null],
    observaciones: [''],
  });

  // Modal Gestión de Asignaturas (8.3 / FT-001)
  readonly modalAsignaturaAbierto = signal<boolean>(false);
  readonly asignaturaEnEdicion = signal<ActividadCurricularPlan | null>(null);
  readonly guardandoAsignatura = signal<boolean>(false);
  readonly deletingAsignaturaId = signal<string | null>(null);
  readonly correlativasSeleccionadas = signal<string[]>([]);

  readonly formAsignatura = this.fb.group({
    codigo: ['', [Validators.required]],
    nombre: ['', [Validators.required]],
    numeroOrden: [null as number | null],
    grupo: ['C.B.I.', [Validators.required]],
    subgrupo: ['1º', [Validators.required]],
    horasReloj: [64, [Validators.required, Validators.min(1)]],
    horasSemanales: [null as number | null, [Validators.min(0)]],
    horasPresenciales: [64, [Validators.min(0)]],
    horasNoPresenciales: [0, [Validators.min(0)]],
    esObligatoria: [true],
  });

  readonly asignaturasDisponiblesCorrelativas = computed(() => {
    const editando = this.asignaturaEnEdicion();
    return this.asignaturas().filter((a) => {
      if (editando?.id && a.id === editando.id) return false;
      if (editando?.nombre && a.nombre.toLowerCase().trim() === editando.nombre.toLowerCase().trim()) return false;
      return true;
    });
  });

  // Métricas de horas por ciclo
  readonly horasCbi = computed(() =>
    this.asignaturas()
      .filter((a) => a.grupo === 'C.B.I.')
      .reduce((acc, curr) => acc + (curr.horasReloj || 0), 0)
  );
  readonly horasTb = computed(() =>
    this.asignaturas()
      .filter((a) => a.grupo === 'T.B.')
      .reduce((acc, curr) => acc + (curr.horasReloj || 0), 0)
  );
  readonly horasTa = computed(() =>
    this.asignaturas()
      .filter((a) => a.grupo === 'T.A.')
      .reduce((acc, curr) => acc + (curr.horasReloj || 0), 0)
  );
  readonly horasCtc = computed(() =>
    this.asignaturas()
      .filter((a) => a.grupo === 'C.T.C.')
      .reduce((acc, curr) => acc + (curr.horasReloj || 0), 0)
  );

  // Métricas de completitud de Actividades Curriculares (8.3)
  readonly asignaturasCompletasCount = computed(() => {
    const tieneEstandar = !!this.planActivo()?.estandarId;
    return this.asignaturas().filter(
      (a) =>
        !!a.codigo?.trim() &&
        !!a.nombre?.trim() &&
        !!a.grupo?.trim() &&
        !!a.subgrupo?.trim() &&
        (a.horasReloj ?? 0) > 0 &&
        tieneEstandar &&
        !!a.seccion22Completa &&
        !!a.seccion3Completa
    ).length;
  });

  // Métricas de Programas analíticos (excluyendo asignaturas INACTIVAS)
  readonly asignaturasActivas = computed(() =>
    this.asignaturas().filter((a) => a.estadoDictado !== 'INACTIVA')
  );

  readonly programasCargadosCount = computed(() => {
    return this.asignaturasActivas().filter((a) => this.obtenerPrograma(a.id)?.estadoCarga === 'CARGADO').length;
  });

  readonly porcentajeProgramas = computed(() => {
    const total = this.asignaturasActivas().length;
    if (total === 0) return 0;
    return Math.round((this.programasCargadosCount() / total) * 100);
  });

  // Completitud global por convocatoria (todos los planes de todas las carreras aprobadas)
  readonly planesCompletos83Count = computed(() => {
    const map = this.resumenCompletitudPorOpcion();
    return this.opcionesCarreraPlan().filter((op) => !!op.planId && !!map[op.key]?.completa83).length;
  });

  readonly todasOpcionesCompletas83 = computed(() => {
    const ops = this.opcionesCarreraPlan();
    return ops.length > 0 && this.planesCompletos83Count() === ops.length;
  });

  readonly planesCompletos84Count = computed(() => {
    const map = this.resumenCompletitudPorOpcion();
    return this.opcionesCarreraPlan().filter((op) => !!op.planId && !!map[op.key]?.completa84).length;
  });

  readonly todasOpcionesCompletas84 = computed(() => {
    const ops = this.opcionesCarreraPlan();
    return ops.length > 0 && this.planesCompletos84Count() === ops.length;
  });

  // Lista oficial de 6 actividades de la dimensión
  readonly listaActividadesDimension = computed(() => {
    const q = this.filtroActividadesTexto().toLowerCase().trim();
    const totalOpciones = this.opcionesCarreraPlan().length;
    const ok83Global = this.todasOpcionesCompletas83();
    const ok84Global = this.todasOpcionesCompletas84();

    const actividades = [
      {
        id: 'GT_007A' as const,
        nombre: 'Gestionar información sobre mecanismos o instancias de gestión y seguimiento relacionadas a la carrera',
        responsable: 'Director de Carrera / Comisión Curricular',
        instrumento: 'Actas de Seguimiento (GT-007A)',
        completada: false,
        estado: 'Pendiente',
      },
      {
        id: 'GT_001' as const,
        nombre: 'Gestionar información sobre organización y gestión de la carrera',
        responsable: 'Dirección de Carrera',
        instrumento: 'Manual de Procedimientos (GT-001)',
        completada: false,
        estado: 'Pendiente',
      },
      {
        id: 'PLAN_FT001' as const,
        nombre: 'Gestionar información de planes de estudio',
        responsable: 'Secretaría Académica / Dirección de Carrera',
        instrumento: 'Resolución Ministerial / Ficha (FT-001)',
        completada: ok83Global,
        estado: ok83Global
          ? 'Completada'
          : totalOpciones > 1
            ? `${this.planesCompletos83Count()}/${totalOpciones} planes completos`
            : this.asignaturas().length > 0
              ? `${this.asignaturasCompletasCount()}/${this.asignaturas().length} completas`
              : 'Pendiente',
      },
      {
        id: 'PROGRAMAS_84' as const,
        nombre: 'Gestionar programas analíticos de las asignaturas',
        responsable: 'Docentes Titulares / Carrera / Comisión Curricular',
        instrumento: 'Programas Vigentes en PDF',
        completada: ok84Global,
        estado: ok84Global
          ? 'Completada'
          : totalOpciones > 1
            ? `${this.planesCompletos84Count()}/${totalOpciones} planes completos`
            : `${this.programasCargadosCount()}/${this.asignaturas().length} cargados`,
      },
      {
        id: 'FT_003' as const,
        nombre: 'Gestionar información de las asignaturas',
        responsable: 'Secretaría Académica / Docentes',
        instrumento: 'Fichas FT-003',
        dependencia: 'Requiere Biblioteca RG-014 y Cuadros SGA',
        completada: false,
        estado: 'Pendiente',
      },
      {
        id: 'GT_006' as const,
        nombre: 'Gestionar información sobre comisiones de planificación y seguimiento de la carrera',
        responsable: 'Comisión de Seguimiento Curricular',
        instrumento: 'Resolución de Designación (GT-006)',
        completada: false,
        estado: 'Pendiente',
      },
    ];

    if (!q) return actividades;
    return actividades.filter(
      (a) =>
        a.nombre.toLowerCase().includes(q) ||
        a.responsable.toLowerCase().includes(q) ||
        a.instrumento.toLowerCase().includes(q)
    );
  });

  // Lista filtrada de asignaturas
  readonly asignaturasFiltradas = computed(() => {
    let lista = this.asignaturas();
    const anio = this.filtroAnio();
    if (anio !== 'TODOS') {
      lista = lista.filter((a) => a.subgrupo === anio);
    }
    const ciclo = this.filtroCiclo();
    if (ciclo !== 'TODOS') {
      lista = lista.filter((a) => a.grupo === ciclo);
    }
    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      lista = lista.filter(
        (a) =>
          a.nombre?.toLowerCase().includes(q) ||
          a.codigo?.toLowerCase().includes(q)
      );
    }
    return lista;
  });

  constructor() {
    effect(() => {
      const disp = this.contextService.carrerasDisponibles();
      const detalle = this.contextService.convocatoriaDetalle();
      const ctxProcesoId = this.contextService.procesoIdActivo();
      if (ctxProcesoId && ctxProcesoId !== this.procesoId()) {
        this.procesoId.set(ctxProcesoId);
      }
      if (disp.length > 0 && detalle) {
        this.carreras.set(disp);
        this.cargarOpcionesCarreraPlan();
      }
    });
  }

  ngOnInit(): void {
    this.notif.registrarTeardown(this.destroyRef);

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const convIdParam = params.get('convocatoriaId');
      const procIdParam = params.get('procesoId');
      const validProcId =
        procIdParam && procIdParam !== convIdParam
          ? procIdParam
          : this.contextService.procesoIdActivo();
      if (validProcId) {
        this.procesoId.set(validProcId);
      }
      const cId = params.get('carreraId') || this.contextService.carreraSeleccionadaId();
      if (cId && cId !== this.carreraSeleccionadaId()) {
        this.carreraSeleccionadaId.set(cId);
        this.cargarPlan(cId);
      }
      const act = params.get('actividad');
      if (
        act === 'PLAN_FT001' ||
        act === 'PROGRAMAS_84' ||
        act === 'GT_007A' ||
        act === 'GT_001' ||
        act === 'FT_003' ||
        act === 'GT_006'
      ) {
        this.actividadSeleccionada.set(act as ActividadCurricularTipo);
      }
    });

    this.cargarCarreras();
    if (this.puedeDesignarDocente()) {
      this.programaService
        .listarDocentesDisponibles()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (docs) => this.docentesDisponibles.set(docs || []),
          error: () => {},
        });
    }
  }

  cargarCarreras(): void {
    const disp = this.contextService.carrerasDisponibles();
    if (disp.length > 0) {
      this.carreras.set(disp);
      this.cargarOpcionesCarreraPlan();
      return;
    }
    this.loading.set(false);
  }

  onCarreraPlanChange(event: Event): void {
    const key = (event.target as HTMLSelectElement).value;
    const op = this.opcionesCarreraPlan().find((o) => o.key === key);
    if (!op) return;
    this.seleccionarOpcionCarreraPlan(op);
  }

  seleccionarOpcionCarreraPlan(op: OpcionCarreraPlan): void {
    this.selectedCarreraPlanKey.set(op.key);
    this.carreraSeleccionadaId.set(op.carreraId);
    if (op.procesoId) {
      this.procesoId.set(op.procesoId);
    }
    this.contextService.seleccionarCarrera(op.carreraId);

    if (op.plan) {
      this.planes.set([op.plan]);
      this.aplicarPlanActivo(op.plan);
    } else {
      this.planes.set([]);
      this.planActivo.set(null);
      this.asignaturas.set([]);
      this.programas.set([]);
      this.actividad83Completada.set(false);
      this.loading.set(false);
    }
  }

  onCarreraChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.carreraSeleccionadaId.set(select.value);
    this.contextService.seleccionarCarrera(select.value);
    this.cargarPlan(select.value);
  }

  cargarPlanPorId(planId: string): void {
    const cached = this.planes().find((p) => p.id === planId);
    if (cached) {
      this.aplicarPlanActivo(cached);
      return;
    }
    this.loading.set(true);
    this.planService.obtenerPlan(planId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (plan) => {
        if (plan) {
          this.aplicarPlanActivo(plan);
        } else {
          this.loading.set(false);
        }
      },
      error: (err) => {
        this.notif.mostrar(this.errorMessage, 'Error al cargar plan de estudios: ' + (err.error?.message || err.message), 6000);
        this.loading.set(false);
      },
    });
  }

  private aplicarPlanActivo(p: PlanEstudioFt001): void {
    this.planActivo.set(p);
    this.formPlan.patchValue({
      nombrePlan: p.nombrePlan || '',
      codigoResolucion: p.codigoResolucion || '',
      anioAprobacion: p.anioAprobacion ?? 2026,
      duracionAnios: p.duracionAnios ?? 5,
      horasTotales: p.horasTotales ?? 0,
      horasPresenciales: p.horasPresenciales ?? p.horasTotales ?? 0,
      horasNoPresenciales: p.horasNoPresenciales ?? 0,
      estructuraSintetica: p.estructuraSintetica || '',
      instanciaFinalGraduacion: p.instanciaFinalGraduacion || '',
      otraInformacion: p.otraInformacion || '',
    });
    if (p.id) {
      this.cargarAsignaturasYProgramas(p.id);
    } else {
      this.loading.set(false);
    }
  }

  cargarPlan(carreraId: string): void {
    this.loading.set(true);
    const procId = this.procesoId() || this.contextService.procesoIdActivo() || undefined;
    this.planService.listarPlanes(carreraId, procId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (planes) => {
        this.planes.set(planes);
        if (planes.length > 0) {
          const activePlanId = this.contextService.planConvocadoActivoId();
          const targetPlan = (activePlanId && planes.find((p) => p.id === activePlanId)) || planes[0];
          this.aplicarPlanActivo(targetPlan);
        } else {
          this.planActivo.set(null);
          this.asignaturas.set([]);
          this.programas.set([]);
          this.actividad83Completada.set(false);
          this.loading.set(false);
        }
      },
      error: (err) => {
        this.notif.mostrar(this.errorMessage, 'Error al cargar planes de estudio: ' + (err.error?.message || err.message), 6000);
        this.loading.set(false);
      },
    });
  }

  inicializarPlanFt001(): void {
    const cId = this.carreraSeleccionadaId() || this.contextService.carreraSeleccionadaId();
    if (!cId) {
      this.notif.mostrar(this.errorMessage, 'Debe seleccionar una carrera de grado para inicializar el plan.', 6000);
      return;
    }
    const pId = this.procesoId() || this.contextService.procesoIdActivo() || undefined;

    this.inicializandoPlan.set(true);
    const dto: PlanEstudioFt001 = {
      carreraId: cId,
      procesoId: pId,
      codigoResolucion: 'RES-CS-INICIAL/2026',
      anioAprobacion: 2026,
      anioInicio: 2026,
      duracionAnios: 5,
      activo: true,
      horasPresenciales: 0,
      horasNoPresenciales: 0,
      horasTotales: 0,
    };

    this.planService.crearPlan(dto).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.inicializandoPlan.set(false);
        this.notif.mostrar(this.successMessage, 'Ficha base de Plan de Estudios (FT-001) creada exitosamente.', 6000);
        this.cargarPlan(cId);
      },
      error: (err) => {
        this.inicializandoPlan.set(false);
        this.notif.mostrar(this.errorMessage, 'Error al inicializar plan de estudios: ' + (err.error?.message || err.message), 6000);
      },
    });
  }

  cargarAsignaturasYProgramas(planId: string): void {
    this.planService.listarAsignaturas(planId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (asigs) => {
        const activas = (asigs || []).filter((a) => a.estadoDictado !== 'INACTIVA' && a.estadoDictado !== 'NO_SE_DICTA');
        this.asignaturas.set(activas);
        this.cargarEstadoActividad83(planId);
        this.planService.obtenerPlan(planId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (p) => {
            if (p) this.planActivo.set(p);
          },
          error: () => {},
        });
        this.programaService.listarProgramas(undefined, planId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (progs) => {
            this.programas.set(progs);
            const activeKey = this.selectedCarreraPlanKey();
            if (activeKey) {
              const cargados = activas.filter(
                (a) => (progs || []).find((p) => p.asignaturaPlanId === a.id)?.estadoCarga === 'CARGADO'
              ).length;
              const completa84 = activas.length > 0 && cargados === activas.length;
              this.resumenCompletitudPorOpcion.update((prev) => ({
                ...prev,
                [activeKey]: {
                  completa83: prev[activeKey]?.completa83 ?? this.actividad83Completada(),
                  completa84,
                },
              }));
            }
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
      error: () => this.loading.set(false),
    });
  }

  cargarEstadoActividad83(planId?: string): void {
    const plan = this.planActivo();
    const effectivePlanId = planId || plan?.id;
    const effectiveProcesoId =
      this.procesoId() || this.contextService.procesoIdActivo() || plan?.procesoId || undefined;
    if (!effectivePlanId && !effectiveProcesoId) {
      this.actividad83Completada.set(false);
      return;
    }

    this.planService
      .obtenerEstadoActividad83(effectiveProcesoId, effectivePlanId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const ok = !!res?.completada || !!res?.todasCompletas;
          this.actividad83Completada.set(ok);
          const activeKey = this.selectedCarreraPlanKey();
          if (activeKey) {
            this.resumenCompletitudPorOpcion.update((prev) => ({
              ...prev,
              [activeKey]: {
                completa83: ok,
                completa84: prev[activeKey]?.completa84 ?? false,
              },
            }));
          }
        },
        error: () => this.actividad83Completada.set(false),
      });
  }

  seleccionarActividad(tipo: ActividadCurricularTipo): void {
    this.actividadSeleccionada.set(tipo);
    this.searchQuery.set('');
    this.notif.limpiar(this.errorMessage);
    this.notif.limpiar(this.successMessage);
  }

  volverAlListado(): void {
    this.actividadSeleccionada.set(null);
    this.searchQuery.set('');
    this.notif.limpiar(this.errorMessage);
    this.notif.limpiar(this.successMessage);
  }

  obtenerPrograma(asignaturaId?: string): ProgramaAnaliticoAsignatura | undefined {
    if (!asignaturaId) return undefined;
    return this.programas().find((p) => p.asignaturaPlanId === asignaturaId);
  }

  guardarDatosPlan(): void {
    const plan = this.planActivo();
    if (!plan?.id) return;

    this.guardandoPlan.set(true);
    const val = this.formPlan.value;
    const dto: PlanEstudioFt001 = {
      ...plan,
      nombrePlan: val.nombrePlan || plan.nombrePlan,
      codigoResolucion: val.codigoResolucion ?? plan.codigoResolucion,
      anioAprobacion: val.anioAprobacion || plan.anioAprobacion,
      duracionAnios: val.duracionAnios || plan.duracionAnios,
      horasTotales: val.horasTotales || plan.horasTotales,
      horasPresenciales: val.horasPresenciales || plan.horasPresenciales,
      horasNoPresenciales: val.horasNoPresenciales || plan.horasNoPresenciales,
      estructuraSintetica: val.estructuraSintetica || plan.estructuraSintetica,
      instanciaFinalGraduacion: val.instanciaFinalGraduacion || plan.instanciaFinalGraduacion,
      otraInformacion: val.otraInformacion || plan.otraInformacion,
    };

    this.planService.actualizarPlan(plan.id, dto).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actualizado) => {
        this.planActivo.set(actualizado);
        const nombreDisplay = actualizado.nombrePlan || actualizado.codigoResolucion || ('Plan ' + (actualizado.anioAprobacion || ''));
        this.opcionesCarreraPlan.update((ops) =>
          ops.map((o) =>
            o.planId === actualizado.id
              ? { ...o, label: `${o.carreraNombre} [${nombreDisplay}]`, plan: actualizado }
              : o
          )
        );
        this.guardandoPlan.set(false);
        this.mostrarEditorPlan.set(false);
        this.notif.mostrar(this.successMessage, 'Ficha de Plan de Estudios (FT-001) actualizada correctamente.', 6000);
      },
      error: (err) => {
        this.notif.mostrar(this.errorMessage, 'Error al actualizar plan: ' + (err.error?.message || err.message), 6000);
        this.guardandoPlan.set(false);
      },
    });
  }

  // --- Modal Subida de Programa PDF ---
  abrirModalSubir(asig: ActividadCurricularPlan): void {
    this.asignaturaSeleccionada.set(asig);
    this.archivoSeleccionado.set(null);
    const prog = this.obtenerPrograma(asig.id);
    if (prog) {
      this.formSubida.patchValue({
        resolucionAprobacion: prog.resolucionAprobacion || 'Resol. HCD 045/24',
        vigenciaDesde: prog.vigenciaDesde || 2024,
        vigenciaHasta: prog.vigenciaHasta || null,
        observaciones: prog.observaciones || '',
      });
    } else {
      this.formSubida.reset({
        resolucionAprobacion: 'Resol. HCD 045/24',
        vigenciaDesde: 2024,
        vigenciaHasta: null,
        observaciones: '',
      });
    }
    this.modalSubirAbierto.set(true);
  }

  cerrarModalSubir(): void {
    this.modalSubirAbierto.set(false);
    this.asignaturaSeleccionada.set(null);
    this.archivoSeleccionado.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.archivoSeleccionado.set(input.files[0]);
    }
  }

  guardarPrograma(): void {
    const asig = this.asignaturaSeleccionada();
    const archivo = this.archivoSeleccionado();

    if (!asig?.id) return;
    if (!archivo) {
      this.notif.mostrar(this.errorMessage, 'Debe seleccionar un archivo PDF para el programa analítico.', 6000);
      return;
    }

    if (this.formSubida.invalid) {
      this.formSubida.markAllAsTouched();
      return;
    }

    this.subiendo.set(true);
    const formVal = this.formSubida.value;
    const plan = this.planActivo();
    const effectiveProcesoId = this.procesoId() || this.contextService.procesoIdActivo() || plan?.procesoId || undefined;

    this.programaService
      .subirPrograma(
        archivo,
        asig.id,
        effectiveProcesoId,
        formVal.resolucionAprobacion || undefined,
        formVal.vigenciaDesde || undefined,
        formVal.vigenciaHasta || undefined,
        formVal.observaciones || undefined
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notif.mostrar(this.successMessage, `Programa analítico de "${asig.nombre}" subido correctamente.`, 6000);
          this.subiendo.set(false);
          this.cerrarModalSubir();
          if (plan?.id) {
            this.cargarAsignaturasYProgramas(plan.id);
          }
        },
        error: (err) => {
          const msg = err.error?.error || err.error?.mensaje || err.error?.message || err.message;
          this.notif.mostrar(this.errorMessage, 'Error al subir programa: ' + msg, 6000);
          this.subiendo.set(false);
        },
      });
  }

  descargarPdf(programa: ProgramaAnaliticoAsignatura): void {
    if (!programa.id) return;
    this.programaService
      .descargarPdfBlob(programa.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = programa.archivoNombre || `programa_${programa.asignaturaNombre || 'analitico'}.pdf`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => window.URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.notif.mostrar(this.errorMessage, 'No se pudo descargar el PDF del programa analítico.', 5000);
        },
      });
  }

  validarYCompletar84(): void {
    const plan = this.planActivo();
    const activas = this.asignaturasActivas();
    if (!plan?.id || activas.length === 0) {
      this.notif.mostrar(
        this.errorMessage,
        'Primero debe cargar las asignaturas del plan de estudios en "Gestionar información de planes de estudio" (FT-001).',
        6000
      );
      return;
    }

    if (this.programasCargadosCount() < activas.length) {
      this.notif.mostrar(
        this.errorMessage,
        `No se puede completar la actividad 8.4: faltan programas analíticos por cargar (${this.programasCargadosCount()} de ${activas.length} cargados).`,
        6000
      );
      return;
    }

    const effectiveProcesoId = this.contextService.procesoIdActivo() || this.procesoId() || plan.procesoId || undefined;

    this.programaService.validarYCompletarActividad84(effectiveProcesoId, plan.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => {
        this.notif.mostrar(this.successMessage, resp.mensaje, 6000);
      },
      error: (err) => {
        const msg = err.error?.error || err.error?.mensaje || err.error?.message || 'Error al validar actividad 8.4';
        this.notif.mostrar(this.errorMessage, msg, 6000);
      },
    });
  }

  // --- Modal Gestión de Asignaturas (8.3 / FT-001) ---
  abrirModalNuevaAsignatura(): void {
    this.asignaturaEnEdicion.set(null);
    this.correlativasSeleccionadas.set([]);
    const total = this.asignaturas().length;
    this.formAsignatura.reset({
      codigo: `ASIG-${String(total + 1).padStart(2, '0')}`,
      nombre: '',
      numeroOrden: total + 1,
      grupo: 'C.B.I.',
      subgrupo: '1º',
      horasReloj: 64,
      horasSemanales: null,
      horasPresenciales: 64,
      horasNoPresenciales: 0,
      esObligatoria: true,
    });
    this.modalAsignaturaAbierto.set(true);
  }

  abrirModalEditarAsignatura(asig: ActividadCurricularPlan): void {
    this.asignaturaEnEdicion.set(asig);
    const corrArray = (asig.correlativas || '')
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== 'sin correlativas previas' && s.toLowerCase() !== 'sin correlatividades previas');
    this.correlativasSeleccionadas.set(corrArray);

    this.formAsignatura.patchValue({
      codigo: asig.codigo || '',
      nombre: asig.nombre || '',
      numeroOrden: asig.numeroOrden ?? null,
      grupo: asig.grupo || 'C.B.I.',
      subgrupo: asig.subgrupo || '1º',
      horasReloj: asig.horasReloj || 64,
      horasSemanales: asig.horasSemanales ?? null,
      horasPresenciales: asig.horasPresenciales || asig.horasReloj || 64,
      horasNoPresenciales: asig.horasNoPresenciales || 0,
      esObligatoria: asig.esObligatoria ?? true,
    });
    this.modalAsignaturaAbierto.set(true);
  }

  cerrarModalAsignatura(): void {
    this.modalAsignaturaAbierto.set(false);
    this.asignaturaEnEdicion.set(null);
    this.correlativasSeleccionadas.set([]);
    this.formAsignatura.reset();
  }

  toggleCorrelativa(nombre: string): void {
    const current = this.correlativasSeleccionadas();
    if (current.includes(nombre)) {
      this.correlativasSeleccionadas.set(current.filter((c) => c !== nombre));
    } else {
      this.correlativasSeleccionadas.set([...current, nombre]);
    }
  }

  guardarAsignatura(): void {
    if (this.formAsignatura.invalid) {
      this.formAsignatura.markAllAsTouched();
      return;
    }

    this.guardandoAsignatura.set(true);
    const val = this.formAsignatura.value;
    const correlativasStr =
      this.asignaturasDisponiblesCorrelativas().length > 0 && this.correlativasSeleccionadas().length > 0
        ? this.correlativasSeleccionadas().join(', ')
        : 'Sin correlativas previas';

    const editando = this.asignaturaEnEdicion();
    const plan = this.planActivo();

    if (!plan?.id) {
      const cId = this.carreraSeleccionadaId() || this.contextService.carreraSeleccionadaId();
      if (!cId) {
        this.guardandoAsignatura.set(false);
        this.notif.mostrar(this.errorMessage, 'Debe seleccionar una carrera de grado para registrar la asignatura.', 6000);
        return;
      }
      const pId = this.procesoId() || this.contextService.procesoIdActivo() || undefined;

      const nuevoPlanDto: PlanEstudioFt001 = {
        carreraId: cId,
        procesoId: pId,
        codigoResolucion: 'RES-CS-INICIAL/2026',
        anioAprobacion: 2026,
        anioInicio: 2026,
        duracionAnios: 5,
        activo: true,
        horasPresenciales: 0,
        horasNoPresenciales: 0,
        horasTotales: 0,
      };

      this.planService.crearPlan(nuevoPlanDto).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (nuevoPlan) => {
          this.planActivo.set(nuevoPlan);
          this.ejecutarGuardadoAsignatura(nuevoPlan.id!, editando, val, correlativasStr);
        },
        error: (err) => {
          this.guardandoAsignatura.set(false);
          this.notif.mostrar(
            this.errorMessage,
            'Error al auto-inicializar plan de estudios: ' + (err.error?.message || err.message),
            6000
          );
        },
      });
      return;
    }

    this.ejecutarGuardadoAsignatura(plan.id, editando, val, correlativasStr);
  }

  private ejecutarGuardadoAsignatura(
    planId: string,
    editando: ActividadCurricularPlan | null,
    val: any,
    correlativasStr: string
  ): void {
    if (editando?.id) {
      const req: ActualizarAsignaturaRequest = {
        id: editando.id,
        codigo: val.codigo || '',
        nombre: val.nombre || '',
        numeroOrden: val.numeroOrden ?? editando.numeroOrden,
        grupo: val.grupo || 'C.B.I.',
        subgrupo: val.subgrupo || '1º',
        horasReloj: Number(val.horasReloj) || 0,
        horasSemanales: val.horasSemanales != null && String(val.horasSemanales) !== '' ? Number(val.horasSemanales) : null,
        horasPresenciales: Number(val.horasPresenciales) || 0,
        horasNoPresenciales: Number(val.horasNoPresenciales) || 0,
        correlativas: correlativasStr,
        esObligatoria: val.esObligatoria ?? true,
      };

      this.planService.actualizarAsignatura(planId, editando.id, req).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.guardandoAsignatura.set(false);
          this.cerrarModalAsignatura();
          this.notif.mostrar(this.successMessage, `Asignatura "${req.nombre}" actualizada exitosamente.`, 6000);
          this.cargarAsignaturasYProgramas(planId);
        },
        error: (err) => {
          this.guardandoAsignatura.set(false);
          this.notif.mostrar(
            this.errorMessage,
            'Error al actualizar asignatura: ' + (err.error?.message || err.error?.error || err.message),
            6000
          );
        },
      });
    } else {
      const req: CrearAsignaturaRequest = {
        codigo: val.codigo || '',
        nombre: val.nombre || '',
        numeroOrden: val.numeroOrden ?? undefined,
        grupo: val.grupo || 'C.B.I.',
        subgrupo: val.subgrupo || '1º',
        horasReloj: Number(val.horasReloj) || 0,
        horasSemanales: val.horasSemanales != null && String(val.horasSemanales) !== '' ? Number(val.horasSemanales) : null,
        horasPresenciales: Number(val.horasPresenciales) || 0,
        horasNoPresenciales: Number(val.horasNoPresenciales) || 0,
        correlativas: correlativasStr,
        esObligatoria: val.esObligatoria ?? true,
      };

      this.planService.crearAsignatura(planId, req).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.guardandoAsignatura.set(false);
          this.cerrarModalAsignatura();
          this.notif.mostrar(this.successMessage, `Asignatura "${req.nombre}" creada exitosamente.`, 6000);
          this.cargarAsignaturasYProgramas(planId);
        },
        error: (err) => {
          this.guardandoAsignatura.set(false);
          this.notif.mostrar(
            this.errorMessage,
            'Error al crear asignatura: ' + (err.error?.message || err.error?.error || err.message),
            6000
          );
        },
      });
    }
  }

  eliminarAsignatura(asig: ActividadCurricularPlan): void {
    if (!asig.id) return;
    const plan = this.planActivo();
    if (!plan?.id) return;

    const confirmado = window.confirm(`¿Está seguro de eliminar la asignatura "${asig.nombre}"?`);
    if (!confirmado) return;

    this.deletingAsignaturaId.set(asig.id);
    this.planService.eliminarAsignatura(plan.id, asig.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.deletingAsignaturaId.set(null);
        this.notif.mostrar(this.successMessage, `Asignatura "${asig.nombre}" eliminada exitosamente.`, 6000);
        this.cargarAsignaturasYProgramas(plan.id!);
      },
      error: (err) => {
        this.deletingAsignaturaId.set(null);
        const msg =
          err.error?.error ||
          err.error?.message ||
          'No se puede eliminar la asignatura porque está vinculada a ámbitos de práctica o es correlativa de otra.';
        this.notif.mostrar(this.errorMessage, msg, 6000);
      },
    });
  }

  cargarOpcionesCarreraPlan(): void {
    const carrerasDisp = this.contextService.carrerasDisponibles();
    const detalle = this.contextService.convocatoriaDetalle();
    if (carrerasDisp.length === 0) {
      this.opcionesCarreraPlan.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    const procIdsPorSincronizar = Array.from(
      new Set(
        carrerasDisp
          .map((car) => {
            const match = detalle?.carrerasPropuestas?.find((cp) => cp.carreraId === car.id);
            return match?.procesoId || (car.id === this.contextService.carreraSeleccionadaId() ? this.contextService.procesoIdActivo() : null);
          })
          .filter((id): id is string => !!id && !this.procesosSincronizados.has(id))
      )
    );

    procIdsPorSincronizar.forEach((id) => this.procesosSincronizados.add(id));

    const listarPlanesPorCarrera$ = forkJoin(
      carrerasDisp.map((car) => {
        const match = detalle?.carrerasPropuestas?.find((cp) => cp.carreraId === car.id);
        const procId = match?.procesoId || (car.id === this.contextService.carreraSeleccionadaId() ? this.contextService.procesoIdActivo() : null);
        return procId
          ? this.planService.listarPlanes(car.id, procId).pipe(catchError(() => of([] as PlanEstudioFt001[])))
          : of([] as PlanEstudioFt001[]);
      })
    );

    const flujo$ = procIdsPorSincronizar.length > 0
      ? forkJoin(
          procIdsPorSincronizar.map((pId) =>
            this.autoevalService
              .copiarDatosCentrales(pId, {
                modo: 'INICIALIZAR_O_AGREGAR_FALTANTES',
                secciones: ['PLANES_Y_ASIGNATURAS'],
              })
              .pipe(catchError(() => of(null)))
          )
        ).pipe(switchMap(() => listarPlanesPorCarrera$))
      : listarPlanesPorCarrera$;

    flujo$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (planesPorCarreraLista) => {
          const opciones: OpcionCarreraPlan[] = [];
          carrerasDisp.forEach((car, idx) => {
            const match = detalle?.carrerasPropuestas?.find((cp) => cp.carreraId === car.id);
            const procId = match?.procesoId || (car.id === this.contextService.carreraSeleccionadaId() ? this.contextService.procesoIdActivo() : null);
            const planes = (planesPorCarreraLista[idx] || []).filter((p) => !!p.procesoId);

            if (planes.length === 0) {
              opciones.push({
                key: `${car.id}::NONE`,
                carreraId: car.id,
                carreraNombre: car.nombre,
                procesoId: procId || null,
                planId: null,
                label: `${car.nombre} [Sin copia de plan en autoevaluación]`,
                plan: null,
              });
            } else {
              planes.forEach((p) => {
                const nombrePlan = p.nombrePlan || p.codigoResolucion || ('Plan ' + (p.anioAprobacion || ''));
                opciones.push({
                  key: `${car.id}::${p.id}`,
                  carreraId: car.id,
                  carreraNombre: car.nombre,
                  procesoId: procId || p.procesoId || null,
                  planId: p.id || null,
                  label: `${car.nombre} [${nombrePlan}]`,
                  plan: p,
                });
              });
            }
          });

          this.opcionesCarreraPlan.set(opciones);
          this.cargarResumenGlobalOpciones(opciones);
          const actual = opciones.find((o) => o.key === this.selectedCarreraPlanKey())
            || opciones.find((o) => o.carreraId === this.carreraSeleccionadaId() && o.plan)
            || opciones[0];

          if (actual) {
            this.seleccionarOpcionCarreraPlan(actual);
          } else {
            this.loading.set(false);
          }
        },
        error: () => this.loading.set(false),
      });
  }

  private cargarResumenGlobalOpciones(opciones: OpcionCarreraPlan[]): void {
    if (opciones.length === 0) {
      this.resumenCompletitudPorOpcion.set({});
      return;
    }
    const checks$ = opciones.map((op) => {
      if (!op.planId) {
        return of({ key: op.key, completa83: false, completa84: false });
      }
      return forkJoin({
        estado83: this.planService
          .obtenerEstadoActividad83(op.procesoId || undefined, op.planId)
          .pipe(catchError(() => of({ completada: false, totalAsignaturas: 0, todasCompletas: false }))),
        progs: this.programaService
          .listarProgramas(undefined, op.planId)
          .pipe(catchError(() => of([] as ProgramaAnaliticoAsignatura[]))),
      }).pipe(
        switchMap(({ estado83, progs }) => {
          const totalAsigs = estado83?.totalAsignaturas ?? 0;
          const cargados = (progs || []).filter((p) => p.estadoCarga === 'CARGADO').length;
          return of({
            key: op.key,
            completa83: !!estado83?.completada || !!estado83?.todasCompletas,
            completa84: totalAsigs > 0 && cargados >= totalAsigs,
          });
        })
      );
    });

    forkJoin(checks$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          const map: Record<string, { completa83: boolean; completa84: boolean }> = {};
          for (const r of rows) {
            map[r.key] = { completa83: r.completa83, completa84: r.completa84 };
          }
          this.resumenCompletitudPorOpcion.set(map);
        },
        error: () => {},
      });
  }

  copiarPlanesMaestrosAConvocatoria(): void {
    const detalle = this.contextService.convocatoriaDetalle();
    const carrerasDisp = this.contextService.carrerasDisponibles();
    const procIds = Array.from(
      new Set(
        carrerasDisp
          .map((car) => {
            const match = detalle?.carrerasPropuestas?.find((cp) => cp.carreraId === car.id);
            return match?.procesoId || (car.id === this.contextService.carreraSeleccionadaId() ? this.contextService.procesoIdActivo() : null);
          })
          .filter((id): id is string => !!id)
      )
    );

    if (procIds.length === 0) {
      this.notif.mostrar(this.errorMessage, 'No hay procesos de acreditación activos en la convocatoria para copiar planes.', 5000);
      return;
    }

    this.copiandoPlanesMaestros.set(true);
    forkJoin(
      procIds.map((pId) =>
        this.autoevalService
          .copiarDatosCentrales(pId, { modo: 'SOLO_FALTANTES', secciones: ['PLANES_Y_ASIGNATURAS'] })
          .pipe(catchError(() => of(null)))
      )
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.copiandoPlanesMaestros.set(false);
          this.notif.mostrar(
            this.successMessage,
            'Planes de estudio y actividades curriculares copiados desde Académica en copia aislada para esta autoevaluación.',
            6000
          );
          this.cargarOpcionesCarreraPlan();
        },
        error: () => {
          this.copiandoPlanesMaestros.set(false);
          this.notif.mostrar(this.errorMessage, 'Error al copiar planes maestros.', 6000);
        },
      });
  }

  puedeSubirProgramaAsignatura(asignaturaId?: string): boolean {
    if (this.puedeDesignarDocente()) {
      return true;
    }
    const userId = this.auth.currentSession?.user?.id;
    if (!userId || !asignaturaId) return false;
    const prog = this.programas().find((p) => p.asignaturaPlanId === asignaturaId);
    if (prog?.docenteDesignadoId && prog.docenteDesignadoId === userId) {
      return true;
    }
    const asig = this.asignaturas().find((a) => a.id === asignaturaId);
    return !!asig?.docenteResponsableId && asig.docenteResponsableId === userId;
  }

  puedeCompletarEstandarAsignatura(asig: ActividadCurricularPlan): boolean {
    if (this.puedeDesignarDocente()) {
      return true;
    }
    const userId = this.auth.currentSession?.user?.id;
    if (!userId || !asig.id) return false;
    if (asig.docenteResponsableId && asig.docenteResponsableId === userId) {
      return true;
    }
    const prog = this.programas().find((p) => p.asignaturaPlanId === asig.id);
    return !!prog?.docenteDesignadoId && prog.docenteDesignadoId === userId;
  }

  abrirModalFichaEstandar(asig: ActividadCurricularPlan): void {
    if (!asig.id) return;
    this.modalFichaActividadId.set(asig.id);
  }

  cerrarModalFichaEstandar(): void {
    this.modalFichaActividadId.set(null);
  }

  onFichaEstandarGuardada(): void {
    const planId = this.planActivo()?.id;
    this.cerrarModalFichaEstandar();
    this.notif.mostrar(this.successMessage, 'Ficha del estándar (Sección 2.2 y 3) guardada exitosamente.', 5000);
    if (planId) {
      this.cargarAsignaturasYProgramas(planId);
      this.cumplimientoRefreshTick.update((n) => n + 1);
    }
  }

  designarDocenteResponsableAsignatura(asignaturaId: string, event: Event): void {
    const planId = this.planActivo()?.id;
    if (!planId) return;
    const select = event.target as HTMLSelectElement;
    const docenteId = select.value;
    const docente = this.docentesDisponibles().find((d) => d.id === docenteId);
    this.designandoResponsableId.set(asignaturaId);

    this.planService
      .designarDocenteResponsable(planId, asignaturaId, docenteId || null, docente?.username ?? null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.designandoResponsableId.set(null);
          this.asignaturas.update((list) =>
            list.map((a) =>
              a.id === asignaturaId
                ? {
                    ...a,
                    docenteResponsableId: updated.docenteResponsableId ?? null,
                    docenteResponsableNombre: updated.docenteResponsableNombre ?? null,
                  }
                : a
            )
          );
          this.programas.update((list) =>
            list.map((p) =>
              p.asignaturaPlanId === asignaturaId
                ? {
                    ...p,
                    docenteDesignadoId: updated.docenteResponsableId ?? undefined,
                    docenteDesignadoNombre: updated.docenteResponsableNombre ?? undefined,
                  }
                : p
            )
          );
          this.notif.mostrar(
            this.successMessage,
            docente ? `Docente responsable "${docente.username}" asignado correctamente.` : 'Docente responsable quitado.',
            4000
          );
        },
        error: (err) => {
          this.designandoResponsableId.set(null);
          this.notif.mostrar(this.errorMessage, 'Error al designar docente responsable: ' + (err.error?.message || err.message), 5000);
        },
      });
  }

  designarDocenteAsignatura(asignaturaId: string, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const docenteId = select.value;
    const docente = this.docentesDisponibles().find((d) => d.id === docenteId);
    this.designandoDocenteId.set(asignaturaId);

    this.programaService
      .designarDocente(asignaturaId, docenteId || null, docente?.username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.designandoDocenteId.set(null);
          const actuales = this.programas();
          const idx = actuales.findIndex((p) => p.asignaturaPlanId === asignaturaId);
          if (idx >= 0) {
            const copia = [...actuales];
            copia[idx] = updated;
            this.programas.set(copia);
          } else {
            this.programas.set([...actuales, updated]);
          }
          this.asignaturas.update((list) =>
            list.map((a) =>
              a.id === asignaturaId
                ? {
                    ...a,
                    docenteResponsableId: updated.docenteDesignadoId ?? null,
                    docenteResponsableNombre: updated.docenteDesignadoNombre ?? null,
                  }
                : a
            )
          );
          this.notif.mostrar(
            this.successMessage,
            docente ? `Docente "${docente.username}" designado correctamente.` : 'Designación removida.',
            4000
          );
        },
        error: (err) => {
          this.designandoDocenteId.set(null);
          this.notif.mostrar(this.errorMessage, 'Error al designar docente: ' + (err.error?.message || err.message), 5000);
        },
      });
  }
}
