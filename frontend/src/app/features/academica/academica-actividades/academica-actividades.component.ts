import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, delay, of, switchMap } from 'rxjs';
import {
  ActividadCurricularCatalogoDto,
  ESTADOS_DICTADO_CATALOGO,
  EstadoDictadoCatalogo,
  FichaEstandarActividadCatalogo,
  GuardarActividadCatalogoRequest,
  GuardarFichaEstandarRequest,
  LaboratorioUsadoDto,
  PlanAsociadoActividadDto,
  PlanVinculoRequest,
  SITUACIONES_CURRICULARES,
  SituacionCurricular,
} from '../../../core/academica/actividad-curricular-catalogo.models';
import { ActividadCurricularCatalogoService } from '../../../core/academica/actividad-curricular-catalogo.service';
import { Auth } from '../../../core/auth/auth';
import {
  AreaCargaHorariaEstandar,
  CargaAreaDto,
  EscalaEstandar,
  EstandarDetalle,
  Grupo22Estandar,
  GrupoPractica24,
  Item22Estandar,
  Respuesta22Dto,
} from '../../../core/estandares/estandar.models';
import { CarreraResponse, EstructuraService } from '../../../core/estructura/estructura.service';
import {
  DatosCentralesService,
  PlanEstudioMaestro,
} from '../../../core/services/datos-centrales.service';
import { SubnavAcademicaComponent } from '../subnav-academica/subnav-academica.component';

export type TabActividad = 'datos' | 'programa22' | 'cargaHoraria';

interface TabActividadConfig {
  key: TabActividad;
  label: string;
  corto: string;
}

interface VinculoPlanDraft {
  planEstudioId: string;
  planNombre: string;
  carreraId: string;
  carreraNombre: string;
  carreraSigla: string;
  tieneEstandar: boolean;
  estandarNombre: string | null;
  situacionCurricular: SituacionCurricular;
  estadoDictado: EstadoDictadoCatalogo;
  numeroOrden: number | null;
  grupo: string;
  subgrupo: string;
  horasReloj: number | null;
  horasPresenciales: number | null;
  horasNoPresenciales: number | null;
  horasSemanales: number | null;
  correlativas: string;
  esExistente: boolean;
}

interface CargaAreaDraft {
  horasTotalPresencial: number;
  horasTotalDistancia: number;
  horasPracticaPresencial: number;
  horasPracticaDistancia: number;
}

interface FichaPlanDraft {
  /** key = estandarItemId, value = array de escalaEvaluacionId seleccionados */
  respuestas22: Record<string, string[]>;
  /** key = areaCargaHorariaId */
  cargas: Record<string, CargaAreaDraft>;
  ambitosFormacionPractica: string;
  horasSemanalTotalPresencial: number;
  horasSemanalTotalDistancia: number;
  horasSemanalPracticaPresencial: number;
  horasSemanalPracticaDistancia: number;
}

export interface ResumenCargaPlan {
  areas311: AreaCargaHorariaEstandar[];
  areas312: AreaCargaHorariaEstandar[];
  total311Pres: number;
  total311Dist: number;
  total311: number;
  total312Pres: number;
  total312Dist: number;
  total312: number;
  semTotal: number;
  semPractica: number;
  errores: string[];
  advertencias: string[];
}

const TABS_ACTIVIDAD: readonly TabActividadConfig[] = [
  { key: 'datos', label: '1. Datos generales', corto: 'Planes y labs' },
  {
    key: 'programa22',
    label: '2. Programa y competencias',
    corto: 'Anexo I · 2.2',
  },
  {
    key: 'cargaHoraria',
    label: '3. Clasificación y carga horaria',
    corto: 'Anexos II y III',
  },
];

@Component({
  selector: 'app-academica-actividades',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SubnavAcademicaComponent],
  templateUrl: './academica-actividades.component.html',
  styleUrl: './academica-actividades.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaActividadesComponent implements OnInit {
  private readonly catalogoService = inject(ActividadCurricularCatalogoService);
  private readonly datosCentrales = inject(DatosCentralesService);
  private readonly estructura = inject(EstructuraService);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly editorDialog = viewChild<ElementRef<HTMLDialogElement>>('editorDialog');
  private readonly tablistRef = viewChild<ElementRef<HTMLElement>>('tablistRef');
  private readonly planTablist22Ref = viewChild<ElementRef<HTMLElement>>('planTablist22Ref');
  private readonly planTablist3Ref = viewChild<ElementRef<HTMLElement>>('planTablist3Ref');
  private readonly denominacionInput = viewChild<ElementRef<HTMLInputElement>>('denominacionInput');

  private readonly searchInput$ = new Subject<{ term: string; inmediato: boolean }>();
  private readonly ariaFlagged = new WeakSet<Element>();
  private announceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingNuevaParaPlanId: string | null = null;
  private pendingEditarActividadPlanId: string | null = null;
  private pendingEditarTab: TabActividad = 'datos';
  private pendingEditarPlanId: string | null = null;

  readonly tabs = TABS_ACTIVIDAD;
  readonly situacionesCurriculares = SITUACIONES_CURRICULARES;
  readonly estadosDictado = ESTADOS_DICTADO_CATALOGO;

  // Catálogos auxiliares y listado
  readonly carreras = signal<CarreraResponse[]>([]);
  readonly planesMaestros = signal<PlanEstudioMaestro[]>([]);
  readonly actividades = signal<ActividadCurricularCatalogoDto[]>([]);

  readonly filtroCarreraId = signal('');
  readonly filtroPlanId = signal('');
  readonly filtroBusqueda = signal('');

  readonly cargando = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly guardandoCatalogo = signal(false);
  readonly guardandoFicha = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  // Estado del diálogo editor de 3 pestañas
  readonly modalAbierto = signal(false);
  readonly editandoId = signal<string | null>(null);
  readonly actividadDetalle = signal<ActividadCurricularCatalogoDto | null>(null);
  readonly tabActiva = signal<TabActividad>('datos');
  readonly activePlanId = signal<string | null>(null);
  readonly errorModal = signal<string | null>(null);
  readonly successModal = signal<string | null>(null);
  readonly announcerText = signal('');

  // Draft Pestaña 1 + Programa Analítico (Pestaña 2)
  readonly draftCodigo = signal('');
  readonly draftDenominacion = signal('');
  readonly draftActivo = signal(true);
  readonly draftProgramaAnalitico = signal('');
  readonly draftVinculos = signal<VinculoPlanDraft[]>([]);
  readonly filtroPlanesModal = signal('');

  // Drafts por plan para Pestaña 2 (2.2) y Pestaña 3 (2.3 / 2.4 / semanal)
  readonly fichaDrafts = signal<Record<string, FichaPlanDraft>>({});

  // Permisos coherentes con el backend
  readonly canManageCatalogo = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA')
  );

  readonly canEditFichaRol = computed(() =>
    this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA',
      'COMISION_AUTOEVALUACION',
      'DOCENTE'
    )
  );

  // Planes maestros filtrados por carrera en la barra superior
  readonly planesFiltradosListado = computed(() => {
    const cid = this.filtroCarreraId();
    const all = this.planesMaestros().filter((p) => p.esMaestro !== false);
    if (!cid) return all;
    return all.filter((p) => p.carreraId === cid);
  });

  // Planes maestros filtrables dentro del multi-selector de Pestaña 1
  readonly planesDisponiblesModal = computed(() => {
    const term = this.filtroPlanesModal().trim().toLowerCase();
    const all = this.planesMaestros().filter((p) => p.esMaestro !== false);
    if (!term) return all;
    return all.filter((p) => {
      const txt = `${p.carreraNombre || ''} ${p.carreraSigla || ''} ${p.nombrePlan || ''} ${p.estandarNombre || ''}`.toLowerCase();
      return txt.includes(term);
    });
  });

  readonly vinculoPlanIds = computed(() => new Set(this.draftVinculos().map((v) => v.planEstudioId)));

  readonly planesAsociadosDetalle = computed<PlanAsociadoActividadDto[]>(
    () => this.actividadDetalle()?.planesAsociados ?? []
  );

  readonly laboratoriosQueUsa = computed<LaboratorioUsadoDto[]>(
    () => this.actividadDetalle()?.laboratoriosQueUsa ?? []
  );

  readonly planActivoDetalle = computed<PlanAsociadoActividadDto | null>(() => {
    const planes = this.planesAsociadosDetalle();
    if (planes.length === 0) return null;
    const pid = this.activePlanId();
    return planes.find((p) => p.planEstudioId === pid) ?? planes[0];
  });

  readonly draftFichaActivo = computed<FichaPlanDraft | null>(() => {
    const plan = this.planActivoDetalle();
    if (!plan) return null;
    return this.fichaDrafts()[plan.planEstudioId] ?? null;
  });

  readonly puedeEditarFichaActiva = computed(() => {
    const plan = this.planActivoDetalle();
    if (!plan || !plan.fichaEstandar) return false;
    return this.canEditFichaRol() && plan.fichaEstandar.puedeEditar !== false;
  });

  readonly resumenCargaActivo = computed<ResumenCargaPlan>(() => {
    const plan = this.planActivoDetalle();
    const draft = this.draftFichaActivo();
    if (!plan || !plan.fichaEstandar || !draft) {
      return {
        areas311: [],
        areas312: [],
        total311Pres: 0,
        total311Dist: 0,
        total311: 0,
        total312Pres: 0,
        total312Dist: 0,
        total312: 0,
        semTotal: 0,
        semPractica: 0,
        errores: [],
        advertencias: [],
      };
    }
    return this.calcularResumenCarga(plan, draft);
  });

  readonly tabIndexActiva = computed(() =>
    Math.max(0, this.tabs.findIndex((t) => t.key === this.tabActiva()))
  );

  constructor() {
    effect(() => {
      const abierto = this.modalAbierto();
      const dialogEl = this.editorDialog()?.nativeElement;
      if (!dialogEl) return;
      if (abierto && !dialogEl.open) {
        dialogEl.showModal();
      } else if (!abierto && dialogEl.open) {
        dialogEl.close();
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.announceTimer) {
        clearTimeout(this.announceTimer);
      }
    });
  }

  ngOnInit(): void {
    this.searchInput$
      .pipe(
        switchMap((ev) => (ev.inmediato ? of(ev.term) : of(ev.term).pipe(delay(250)))),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.cargarActividades();
      });

    this.estructura
      .listarCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cs) => this.carreras.set(cs || []),
        error: () => this.errorMessage.set('No se pudo cargar la lista de carreras.'),
      });

    const qp = this.route.snapshot.queryParamMap;
    const qpPlanId = qp.get('planId') || '';
    const qpAccion = qp.get('accion') || '';
    const qpCatalogoId = qp.get('catalogoId') || '';
    const qpActividadPlanId = qp.get('actividadPlanId') || '';
    const qpTabRaw = qp.get('tab');
    const qpTab: TabActividad =
      qpTabRaw === 'programa22' || qpTabRaw === 'cargaHoraria' ? qpTabRaw : 'datos';
    const qpQ = qp.get('q') || '';

    if (qpPlanId) {
      this.filtroPlanId.set(qpPlanId);
    }
    if (qpQ) {
      this.filtroBusqueda.set(qpQ);
    }
    if (qpAccion === 'nueva' && this.canManageCatalogo()) {
      this.pendingNuevaParaPlanId = qpPlanId || '__NO_PLAN__';
    } else if (qpCatalogoId) {
      this.activePlanId.set(qpPlanId || null);
      this.abrirDetalle(qpCatalogoId, qpTab);
    } else if (qpActividadPlanId) {
      this.pendingEditarActividadPlanId = qpActividadPlanId;
      this.pendingEditarTab = qpTab;
      this.pendingEditarPlanId = qpPlanId || null;
    }

    this.datosCentrales
      .getPlanesEstudio()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ps) => {
          this.planesMaestros.set((ps || []).filter((p) => p.esMaestro !== false));
          if (this.pendingNuevaParaPlanId) {
            const targetPlan =
              this.pendingNuevaParaPlanId === '__NO_PLAN__' ? '' : this.pendingNuevaParaPlanId;
            this.pendingNuevaParaPlanId = null;
            if (targetPlan) {
              this.filtroPlanId.set(targetPlan);
            }
            this.abrirNueva();
          }
        },
        error: () => this.errorMessage.set('No se pudo cargar la lista de planes de estudio.'),
      });

    this.cargarActividades();
  }

  // ── Filtros y Listado ────────────────────────────────────────────────────

  onFiltroCarreraChange(carreraId: string): void {
    this.filtroCarreraId.set(carreraId);
    const planActual = this.filtroPlanId();
    if (planActual && carreraId) {
      const plan = this.planesMaestros().find((p) => p.id === planActual);
      if (!plan || plan.carreraId !== carreraId) {
        this.filtroPlanId.set('');
      }
    }
    this.searchInput$.next({ term: this.filtroBusqueda(), inmediato: true });
  }

  onFiltroPlanChange(planId: string): void {
    this.filtroPlanId.set(planId);
    this.searchInput$.next({ term: this.filtroBusqueda(), inmediato: true });
  }

  onSearchInput(term: string): void {
    this.filtroBusqueda.set(term);
    this.searchInput$.next({ term, inmediato: false });
  }

  limpiarFiltros(): void {
    this.filtroCarreraId.set('');
    this.filtroPlanId.set('');
    this.filtroBusqueda.set('');
    this.searchInput$.next({ term: '', inmediato: true });
  }

  cargarActividades(): void {
    this.cargando.set(true);
    this.catalogoService
      .listar({
        carreraId: this.filtroCarreraId() || undefined,
        planEstudioId: this.filtroPlanId() || undefined,
        q: this.filtroBusqueda() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          const items = lista || [];
          this.actividades.set(items);
          this.cargando.set(false);
          if (this.pendingEditarActividadPlanId) {
            const targetAsigId = this.pendingEditarActividadPlanId;
            const targetTab = this.pendingEditarTab;
            const targetPlanId = this.pendingEditarPlanId;
            this.pendingEditarActividadPlanId = null;
            this.pendingEditarPlanId = null;
            const match = items.find((act) =>
              (act.planesAsociados || []).some((p) => p.actividadPlanId === targetAsigId)
            );
            if (match) {
              if (targetPlanId) {
                this.activePlanId.set(targetPlanId);
              }
              this.abrirDetalle(match.id, targetTab);
            }
          }
        },
        error: (err) => {
          this.cargando.set(false);
          this.errorMessage.set(
            err.error?.message || 'Error al cargar el catálogo de actividades curriculares.'
          );
        },
      });
  }

  // ── Apertura / Cierre de Modal ───────────────────────────────────────────

  abrirNueva(): void {
    this.editandoId.set(null);
    this.actividadDetalle.set(null);
    this.tabActiva.set('datos');
    this.activePlanId.set(null);
    this.errorModal.set(null);
    this.successModal.set(null);

    this.draftCodigo.set('');
    this.draftDenominacion.set('');
    this.draftActivo.set(true);
    this.draftProgramaAnalitico.set('');
    this.filtroPlanesModal.set('');
    this.fichaDrafts.set({});

    const prePlanId = this.filtroPlanId();
    if (prePlanId) {
      const plan = this.planesMaestros().find((p) => p.id === prePlanId);
      this.draftVinculos.set(plan ? [this.crearVinculoDesdePlanMaestro(plan)] : []);
    } else {
      this.draftVinculos.set([]);
    }

    this.modalAbierto.set(true);
  }

  abrirDetalle(catalogoId: string, tabInicial: TabActividad = 'datos'): void {
    this.cargandoDetalle.set(true);
    this.errorMessage.set(null);
    this.errorModal.set(null);
    this.successModal.set(null);

    this.catalogoService
      .obtenerDetalle(catalogoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (det) => {
          this.cargandoDetalle.set(false);
          this.hidratarDesdeDetalle(det, true);
          this.tabActiva.set(tabInicial);
          this.modalAbierto.set(true);
        },
        error: (err) => {
          this.cargandoDetalle.set(false);
          this.errorMessage.set(
            err.error?.message || 'No se pudo cargar el detalle de la actividad curricular.'
          );
        },
      });
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.errorModal.set(null);
    this.successModal.set(null);
    const qp = this.route.snapshot.queryParamMap;
    if (qp.has('accion') || qp.has('catalogoId') || qp.has('actividadPlanId') || qp.has('tab')) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { accion: null, catalogoId: null, actividadPlanId: null, tab: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.cerrarModal();
  }

  private hidratarDesdeDetalle(
    det: ActividadCurricularCatalogoDto,
    reconstruirFichas: boolean,
    preservarBorradorTab1 = false
  ): void {
    this.editandoId.set(det.id);
    this.actividadDetalle.set(det);
    this.draftProgramaAnalitico.set(det.programaAnaliticoTexto || '');

    if (!preservarBorradorTab1) {
      this.draftCodigo.set(det.codigo || '');
      this.draftDenominacion.set(det.denominacion || '');
      this.draftActivo.set(det.activo !== false);
      this.filtroPlanesModal.set('');

      const planesMap = new Map(this.planesMaestros().map((p) => [p.id, p]));
      this.draftVinculos.set(
        (det.planesAsociados || []).map((pa) => {
          const pm = planesMap.get(pa.planEstudioId);
          return {
            planEstudioId: pa.planEstudioId,
            planNombre: pa.planNombre,
            carreraId: pa.carreraId,
            carreraNombre: pa.carreraNombre,
            carreraSigla: pa.carreraSigla,
            tieneEstandar: pa.fichaEstandar != null || !!pm?.estandarId,
            estandarNombre: pa.fichaEstandar?.estandar?.nombre ?? pm?.estandarNombre ?? null,
            situacionCurricular: this.normalizarSituacion(pa.situacionCurricular),
            estadoDictado: this.normalizarEstadoDictado(pa.estadoDictado),
            numeroOrden: pa.numeroOrden ?? null,
            grupo: pa.grupo ?? '',
            subgrupo: pa.subgrupo ?? '',
            horasReloj: pa.horasReloj ?? null,
            horasPresenciales: pa.horasPresenciales ?? null,
            horasNoPresenciales: pa.horasNoPresenciales ?? null,
            horasSemanales: pa.horasSemanales ?? null,
            correlativas: pa.correlativas ?? '',
            esExistente: true,
          };
        })
      );
    }

    const prevDrafts = this.fichaDrafts();
    const nextDrafts: Record<string, FichaPlanDraft> = {};
    for (const pa of det.planesAsociados || []) {
      if (!pa.fichaEstandar) continue;
      if (!reconstruirFichas && prevDrafts[pa.planEstudioId]) {
        nextDrafts[pa.planEstudioId] = prevDrafts[pa.planEstudioId];
      } else {
        nextDrafts[pa.planEstudioId] = this.crearFichaDraftDesdeDto(pa.fichaEstandar);
      }
    }
    this.fichaDrafts.set(nextDrafts);

    const actualPlanId = this.activePlanId();
    const existePlan = (det.planesAsociados || []).some((p) => p.planEstudioId === actualPlanId);
    if (!existePlan) {
      this.activePlanId.set(det.planesAsociados?.[0]?.planEstudioId ?? null);
    }
  }

  private crearVinculoDesdePlanMaestro(plan: PlanEstudioMaestro): VinculoPlanDraft {
    return {
      planEstudioId: plan.id,
      planNombre: plan.nombrePlan,
      carreraId: plan.carreraId,
      carreraNombre: plan.carreraNombre || 'Carrera',
      carreraSigla: plan.carreraSigla || '',
      tieneEstandar: !!plan.estandarId,
      estandarNombre: plan.estandarNombre || null,
      situacionCurricular: 'OBLIGATORIA',
      estadoDictado: 'ACTIVA',
      numeroOrden: null,
      grupo: '',
      subgrupo: '',
      horasReloj: null,
      horasPresenciales: null,
      horasNoPresenciales: null,
      horasSemanales: null,
      correlativas: '',
      esExistente: false,
    };
  }

  private crearFichaDraftDesdeDto(ficha: FichaEstandarActividadCatalogo): FichaPlanDraft {
    const est = ficha.estandar;
    const respuestas22: Record<string, string[]> = {};
    for (const r of ficha.respuestas22 || []) {
      if (!r.estandarItemId || !r.escalaEvaluacionId) continue;
      const prev = respuestas22[r.estandarItemId] || [];
      if (!prev.includes(r.escalaEvaluacionId)) {
        respuestas22[r.estandarItemId] = [...prev, r.escalaEvaluacionId];
      }
    }

    const cargas: Record<string, CargaAreaDraft> = {};
    for (const a of est.areasCargaHoraria || []) {
      if (!a.id) continue;
      cargas[a.id] = {
        horasTotalPresencial: 0,
        horasTotalDistancia: 0,
        horasPracticaPresencial: 0,
        horasPracticaDistancia: 0,
      };
    }
    for (const c of ficha.cargasPorArea || []) {
      if (!c.areaCargaHorariaId) continue;
      cargas[c.areaCargaHorariaId] = {
        horasTotalPresencial: this.nonNegativeInt(c.horasTotalPresencial),
        horasTotalDistancia: this.nonNegativeInt(c.horasTotalDistancia),
        horasPracticaPresencial: this.nonNegativeInt(c.horasPracticaPresencial),
        horasPracticaDistancia: this.nonNegativeInt(c.horasPracticaDistancia),
      };
    }

    const res = ficha.resumenCarga;
    return {
      respuestas22,
      cargas,
      ambitosFormacionPractica: res?.ambitosFormacionPractica || '',
      horasSemanalTotalPresencial: this.nonNegativeInt(res?.horasSemanalTotalPresencial),
      horasSemanalTotalDistancia: this.nonNegativeInt(res?.horasSemanalTotalDistancia),
      horasSemanalPracticaPresencial: this.nonNegativeInt(res?.horasSemanalPracticaPresencial),
      horasSemanalPracticaDistancia: this.nonNegativeInt(res?.horasSemanalPracticaDistancia),
    };
  }

  // ── Navegación de Pestañas (WAI-ARIA roving tabindex) ────────────────────

  seleccionarTab(tab: TabActividad): void {
    this.tabActiva.set(tab);
    this.errorModal.set(null);
    const btn = this.tablistRef()?.nativeElement.querySelector<HTMLButtonElement>(
      `#act-tab-${tab}`
    );
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  irTabAnterior(): void {
    const idx = this.tabIndexActiva();
    if (idx > 0) this.seleccionarTab(this.tabs[idx - 1].key);
  }

  irTabSiguiente(): void {
    const idx = this.tabIndexActiva();
    if (idx < this.tabs.length - 1) this.seleccionarTab(this.tabs[idx + 1].key);
  }

  onTabKeydown(event: KeyboardEvent, index: number): void {
    const last = this.tabs.length - 1;
    let nextIdx: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        nextIdx = index === last ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        nextIdx = index === 0 ? last : index - 1;
        break;
      case 'Home':
        nextIdx = 0;
        break;
      case 'End':
        nextIdx = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    const targetTab = this.tabs[nextIdx];
    this.seleccionarTab(targetTab.key);
    this.tablistRef()
      ?.nativeElement.querySelector<HTMLButtonElement>(`#act-tab-${targetTab.key}`)
      ?.focus();
  }

  seleccionarPlanActivo(planEstudioId: string, scope: '22' | '3' = '3'): void {
    this.activePlanId.set(planEstudioId);
    this.errorModal.set(null);
    const host =
      scope === '22' ? this.planTablist22Ref()?.nativeElement : this.planTablist3Ref()?.nativeElement;
    host
      ?.querySelector<HTMLButtonElement>(`[data-plan-id="${planEstudioId}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  onPlanTabKeydown(event: KeyboardEvent, index: number, scope: '22' | '3'): void {
    const planes = this.planesAsociadosDetalle();
    if (planes.length === 0) return;
    const last = planes.length - 1;
    let nextIdx: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        nextIdx = index === last ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        nextIdx = index === 0 ? last : index - 1;
        break;
      case 'Home':
        nextIdx = 0;
        break;
      case 'End':
        nextIdx = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    const targetPlan = planes[nextIdx];
    this.seleccionarPlanActivo(targetPlan.planEstudioId, scope);
    const host =
      scope === '22' ? this.planTablist22Ref()?.nativeElement : this.planTablist3Ref()?.nativeElement;
    host
      ?.querySelector<HTMLButtonElement>(`[data-plan-id="${targetPlan.planEstudioId}"]`)
      ?.focus();
  }

  // ── Gestión de Vínculos de Planes (Pestaña 1) ────────────────────────────

  togglePlanVinculo(plan: PlanEstudioMaestro, checked: boolean): void {
    if (!this.canManageCatalogo()) return;
    if (checked) {
      if (this.vinculoPlanIds().has(plan.id)) return;
      this.draftVinculos.update((list) => [...list, this.crearVinculoDesdePlanMaestro(plan)]);
    } else {
      this.draftVinculos.update((list) => list.filter((v) => v.planEstudioId !== plan.id));
    }
  }

  quitarVinculo(planEstudioId: string): void {
    if (!this.canManageCatalogo()) return;
    this.draftVinculos.update((list) => list.filter((v) => v.planEstudioId !== planEstudioId));
  }

  patchVinculo(planEstudioId: string, patch: Partial<VinculoPlanDraft>): void {
    this.draftVinculos.update((list) =>
      list.map((v) => (v.planEstudioId === planEstudioId ? { ...v, ...patch } : v))
    );
  }

  onHorasRelojVinculoChange(planEstudioId: string, raw: string | number | null): void {
    if (raw === '' || raw === null || raw === undefined) {
      this.patchVinculo(planEstudioId, { horasReloj: null });
      return;
    }
    const parsed = Number(raw);
    this.patchVinculo(planEstudioId, {
      horasReloj: Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : null,
    });
  }

  // ── Guardado Catálogo (Pestaña 1) y Programa Analítico (Pestaña 2) ───────

  guardarCatalogo(soloPrograma = false): void {
    if (!this.canManageCatalogo()) return;
    const id = this.editandoId();
    const detalleActual = this.actividadDetalle();

    if (soloPrograma && (!id || !detalleActual)) {
      return;
    }

    let request: GuardarActividadCatalogoRequest;
    if (soloPrograma && detalleActual) {
      // Envía únicamente el programa analítico junto con los últimos metadatos persistidos
      // para no cometer ni descartar cambios aún sin guardar de la Pestaña 1.
      request = {
        codigo: detalleActual.codigo,
        denominacion: detalleActual.denominacion,
        programaAnaliticoTexto: this.draftProgramaAnalitico().trim() || null,
        activo: detalleActual.activo,
      };
    } else {
      const denominacion = this.draftDenominacion().trim();
      if (!denominacion) {
        this.errorModal.set('La denominación de la actividad curricular es obligatoria.');
        if (this.tabActiva() !== 'datos') {
          this.seleccionarTab('datos');
        }
        setTimeout(() => this.denominacionInput()?.nativeElement.focus(), 0);
        return;
      }

      request = {
        codigo: this.draftCodigo().trim() || null,
        denominacion,
        programaAnaliticoTexto: this.draftProgramaAnalitico().trim() || null,
        activo: this.draftActivo(),
        planesAsociados: this.draftVinculos().map<PlanVinculoRequest>((v) => ({
          planEstudioId: v.planEstudioId,
          situacionCurricular: v.situacionCurricular,
          numeroOrden: v.numeroOrden,
          grupo: v.esExistente ? v.grupo.trim() : v.grupo.trim() || null,
          subgrupo: v.esExistente ? v.subgrupo.trim() : v.subgrupo.trim() || null,
          horasReloj: v.horasReloj,
          horasPresenciales: v.horasPresenciales,
          horasNoPresenciales: v.horasNoPresenciales,
          horasSemanales: v.horasSemanales,
          correlativas: v.esExistente ? v.correlativas.trim() : v.correlativas.trim() || null,
          estadoDictado: v.estadoDictado,
        })),
      };
    }

    this.guardandoCatalogo.set(true);
    this.errorModal.set(null);
    this.successModal.set(null);

    const obs$ = id
      ? this.catalogoService.actualizar(id, request)
      : this.catalogoService.crear(request);

    obs$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.guardandoCatalogo.set(false);
        this.hidratarDesdeDetalle(saved, false, soloPrograma);
        this.successModal.set(
          soloPrograma
            ? 'Programa analítico actualizado correctamente sin alterar los vínculos ni cargas por plan.'
            : id
              ? 'Datos generales y planes asociados actualizados correctamente.'
              : 'Actividad curricular creada. Ya puede completar las pestañas 2 y 3 por cada plan asociado.'
        );
        this.cargarActividades();
      },
      error: (err) => {
        this.guardandoCatalogo.set(false);
        this.errorModal.set(
          err.error?.message ||
            'No se pudo guardar la actividad curricular. Verifique los datos y si algún plan tiene registros vinculados.'
        );
      },
    });
  }

  // ── Sección 2.2 (Pestaña 2) — Escalas estrictas por formaEvaluacionId ────

  tieneSeccion22Activa(estandar: EstandarDetalle): boolean {
    if (estandar.desarrollaCompetencias22 === false) return false;
    if (estandar.tipoSeccion22 === 'NINGUNA' || estandar.tipoEvaluacion22 === 'NINGUNA') {
      return false;
    }
    return true;
  }

  getGrupos22Activos(estandar: EstandarDetalle): Grupo22Estandar[] {
    const grupos = estandar.grupos22 || [];
    return estandar.agrupaCompetencias22 === false
      ? grupos
      : grupos.filter((g) => g.habilitado !== false);
  }

  getNombreFormaEvaluacion(estandar: EstandarDetalle, item: Item22Estandar): string | null {
    if (item.formaEvaluacionId) {
      const forma = (estandar.formasEvaluacion22 || []).find(
        (f) => f.id === item.formaEvaluacionId
      );
      if (forma) return forma.nombre;
    }
    if (item.formaEvaluacionCodigo) {
      const codNorm = item.formaEvaluacionCodigo.trim().toLowerCase();
      const forma = (estandar.formasEvaluacion22 || []).find(
        (f) => (f.codigo || '').trim().toLowerCase() === codNorm
      );
      if (forma) return forma.nombre;
      return item.formaEvaluacionCodigo;
    }
    return null;
  }

  /**
   * Review Focus #3: devuelve exactamente las escalas pertenecientes a item.formaEvaluacionId.
   * Solo recurre a estandar.escalas globales cuando el ítem no tiene formaEvaluacionId (estándares legacy).
   */
  getEscalasParaItem(estandar: EstandarDetalle, item: Item22Estandar): EscalaEstandar[] {
    let raw: EscalaEstandar[] = [];
    if (item.formaEvaluacionId) {
      const forma = (estandar.formasEvaluacion22 || []).find(
        (f) => f.id === item.formaEvaluacionId
      );
      if (forma && forma.escalas && forma.escalas.length > 0) {
        raw = forma.escalas;
      } else {
        raw = (estandar.escalas || []).filter(
          (e) => e.formaEvaluacionId === item.formaEvaluacionId
        );
      }
    } else if (item.formaEvaluacionCodigo) {
      const codNorm = item.formaEvaluacionCodigo.trim().toLowerCase();
      const forma = (estandar.formasEvaluacion22 || []).find(
        (f) => (f.codigo || '').trim().toLowerCase() === codNorm
      );
      if (forma && forma.escalas && forma.escalas.length > 0) {
        raw = forma.escalas;
      } else {
        raw = (estandar.escalas || []).filter(
          (e) => (e.formaEvaluacionCodigo || '').trim().toLowerCase() === codNorm
        );
      }
    } else {
      raw = estandar.escalas || [];
    }
    return raw.filter((e) => !!e.id).slice().sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  }

  isEscalaSeleccionada(itemId: string | undefined, escalaId: string | undefined): boolean {
    if (!itemId || !escalaId) return false;
    const draft = this.draftFichaActivo();
    if (!draft) return false;
    return (draft.respuestas22[itemId] || []).includes(escalaId);
  }

  seleccionarEscalaUnica(itemId: string | undefined, escalaId: string | undefined): void {
    const plan = this.planActivoDetalle();
    if (!plan || !itemId || !escalaId || !this.puedeEditarFichaActiva()) return;
    this.updateFichaDraft(plan.planEstudioId, (draft) => ({
      ...draft,
      respuestas22: {
        ...draft.respuestas22,
        [itemId]: [escalaId],
      },
    }));
  }

  toggleEscalaMultiple(
    itemId: string | undefined,
    escalaId: string | undefined,
    checked: boolean
  ): void {
    const plan = this.planActivoDetalle();
    if (!plan || !itemId || !escalaId || !this.puedeEditarFichaActiva()) return;
    this.updateFichaDraft(plan.planEstudioId, (draft) => {
      const current = draft.respuestas22[itemId] || [];
      const next = checked
        ? current.includes(escalaId)
          ? current
          : [...current, escalaId]
        : current.filter((id) => id !== escalaId);
      return {
        ...draft,
        respuestas22: {
          ...draft.respuestas22,
          [itemId]: next,
        },
      };
    });
  }

  contarProgreso22(plan: PlanAsociadoActividadDto): {
    respondidos: number;
    totalItems: number;
    totalMarcas: number;
  } {
    const ficha = plan.fichaEstandar;
    const draft = this.fichaDrafts()[plan.planEstudioId];
    if (!ficha || !draft || !this.tieneSeccion22Activa(ficha.estandar)) {
      return { respondidos: 0, totalItems: 0, totalMarcas: 0 };
    }
    const grupos = this.getGrupos22Activos(ficha.estandar);
    let totalItems = 0;
    let respondidos = 0;
    let totalMarcas = 0;
    for (const g of grupos) {
      for (const it of g.items || []) {
        if (!it.id) continue;
        totalItems += 1;
        const validIds = new Set(this.getEscalasParaItem(ficha.estandar, it).map((e) => e.id!));
        const selected = (draft.respuestas22[it.id] || []).filter((sid) => validIds.has(sid));
        if (selected.length > 0) {
          respondidos += 1;
          totalMarcas += selected.length;
        }
      }
    }
    return { respondidos, totalItems, totalMarcas };
  }

  // ── Sección 2.3 / 2.4 / Semanal (Pestaña 3) ──────────────────────────────

  getAreas311(estandar: EstandarDetalle): AreaCargaHorariaEstandar[] {
    if (estandar.habilitar311 === false) return [];
    return (estandar.areasCargaHoraria || [])
      .filter((a) => a.habilitada !== false)
      .filter((a) => !a.tipoSeccion || a.tipoSeccion === 'CARGA_TOTAL_311')
      .slice()
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  }

  getAreas312Planas(estandar: EstandarDetalle): AreaCargaHorariaEstandar[] {
    if (estandar.habilitar312 === false) return [];
    return (estandar.areasCargaHoraria || [])
      .filter((a) => a.habilitada !== false)
      .filter((a) => a.tipoSeccion === 'PRACTICA_312')
      .slice()
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  }

  getGruposPractica24Activos(estandar: EstandarDetalle): GrupoPractica24[] {
    if (estandar.habilitar312 === false || !estandar.practicaDistribuidaEnGrupos) return [];
    return (estandar.gruposPractica24 || [])
      .filter((g) => g.habilitado !== false)
      .map((g) => ({
        ...g,
        items: (g.items || [])
          .filter((it) => it.habilitada !== false)
          .slice()
          .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)),
      }))
      .slice()
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  }

  getValorCarga(areaId: string | undefined, field: keyof CargaAreaDraft): number {
    if (!areaId) return 0;
    const draft = this.draftFichaActivo();
    if (!draft) return 0;
    return draft.cargas[areaId]?.[field] ?? 0;
  }

  setValorCarga(
    areaId: string | undefined,
    field: keyof CargaAreaDraft,
    raw: string | number | null
  ): void {
    const plan = this.planActivoDetalle();
    if (!plan || !areaId || !this.puedeEditarFichaActiva()) return;
    const val = this.nonNegativeInt(raw);
    this.updateFichaDraft(plan.planEstudioId, (draft) => {
      const prev: CargaAreaDraft = draft.cargas[areaId] || {
        horasTotalPresencial: 0,
        horasTotalDistancia: 0,
        horasPracticaPresencial: 0,
        horasPracticaDistancia: 0,
      };
      return {
        ...draft,
        cargas: {
          ...draft.cargas,
          [areaId]: {
            ...prev,
            [field]: val,
          },
        },
      };
    });
  }

  getSubtotalGrupo24(grupo: GrupoPractica24): { pres: number; dist: number; total: number } {
    let pres = 0;
    let dist = 0;
    for (const it of grupo.items || []) {
      pres += this.getValorCarga(it.id, 'horasPracticaPresencial');
      dist += this.getValorCarga(it.id, 'horasPracticaDistancia');
    }
    return { pres, dist, total: pres + dist };
  }

  tieneMinimosEnAreas(areas: AreaCargaHorariaEstandar[] | null | undefined): boolean {
    return (areas || []).some((a) => a.horasMinimasCarrera != null && a.horasMinimasCarrera > 0);
  }

  insertarAmbitosVinculadosEnDescripcion(): void {
    const plan = this.planActivoDetalle();
    const draft = this.draftFichaActivo();
    const labs = this.laboratoriosQueUsa();
    if (!plan || !draft || !this.puedeEditarFichaActiva() || labs.length === 0) return;

    const existentes = (draft.ambitosFormacionPractica || '').trim();
    const nombres = labs
      .map((l) => (l.denominacion || '').trim())
      .filter((n) => n.length > 0 && !existentes.toLowerCase().includes(n.toLowerCase()));
    if (nombres.length === 0) return;

    const textoNuevo = existentes ? `${existentes}, ${nombres.join(', ')}` : nombres.join(', ');
    this.setResumenField('ambitosFormacionPractica', textoNuevo);
  }

  setResumenField(
    field:
      | 'ambitosFormacionPractica'
      | 'horasSemanalTotalPresencial'
      | 'horasSemanalTotalDistancia'
      | 'horasSemanalPracticaPresencial'
      | 'horasSemanalPracticaDistancia',
    raw: string | number | null
  ): void {
    const plan = this.planActivoDetalle();
    if (!plan || !this.puedeEditarFichaActiva()) return;
    this.updateFichaDraft(plan.planEstudioId, (draft) => {
      if (field === 'ambitosFormacionPractica') {
        return {
          ...draft,
          ambitosFormacionPractica: String(raw ?? ''),
        };
      }
      return {
        ...draft,
        [field]: this.nonNegativeInt(raw),
      };
    });
  }

  private updateFichaDraft(
    planEstudioId: string,
    updater: (prev: FichaPlanDraft) => FichaPlanDraft
  ): void {
    this.fichaDrafts.update((all) => {
      const prev = all[planEstudioId];
      if (!prev) return all;
      return {
        ...all,
        [planEstudioId]: updater(prev),
      };
    });
  }

  private calcularResumenCarga(
    plan: PlanAsociadoActividadDto,
    draft: FichaPlanDraft
  ): ResumenCargaPlan {
    const est = plan.fichaEstandar!.estandar;
    const areas311 = this.getAreas311(est);
    const areas312 = this.getAreas312Planas(est);

    let total311Pres = 0;
    let total311Dist = 0;
    const totalPresPorCodigo = new Map<string, number>();
    const totalDistPorCodigo = new Map<string, number>();

    for (const a of areas311) {
      if (!a.id) continue;
      const c = draft.cargas[a.id];
      const p = this.nonNegativeInt(c?.horasTotalPresencial);
      const d = this.nonNegativeInt(c?.horasTotalDistancia);
      total311Pres += p;
      total311Dist += d;
      if (a.codigo) {
        const key = a.codigo.trim().toUpperCase();
        totalPresPorCodigo.set(key, (totalPresPorCodigo.get(key) ?? 0) + p);
        totalDistPorCodigo.set(key, (totalDistPorCodigo.get(key) ?? 0) + d);
      }
    }

    let total312Pres = 0;
    let total312Dist = 0;
    const errores: string[] = [];
    const advertencias: string[] = [];

    for (const a of areas312) {
      if (!a.id) continue;
      const c = draft.cargas[a.id];
      const pp = this.nonNegativeInt(c?.horasPracticaPresencial);
      const pd = this.nonNegativeInt(c?.horasPracticaDistancia);
      total312Pres += pp;
      total312Dist += pd;
      if (a.codigo) {
        const key = a.codigo.trim().toUpperCase();
        if (totalPresPorCodigo.has(key)) {
          const maxP = totalPresPorCodigo.get(key) ?? 0;
          const maxD = totalDistPorCodigo.get(key) ?? 0;
          if (pp > maxP) {
            errores.push(
              `Práctica presencial (${pp} hs) supera el total presencial (${maxP} hs) en "${a.nombre}".`
            );
          }
          if (pd > maxD) {
            errores.push(
              `Práctica a distancia (${pd} hs) supera el total a distancia (${maxD} hs) en "${a.nombre}".`
            );
          }
        }
      }
    }

    const total311 = total311Pres + total311Dist;
    const total312 = total312Pres + total312Dist;
    const horasReloj = plan.horasReloj ?? plan.fichaEstandar?.asignaturaHorasReloj ?? 0;

    if (areas311.length > 0 && (total312Pres > total311Pres || total312Dist > total311Dist)) {
      errores.push(
        `Las horas de formación práctica (2.4: ${total312Pres} pres. / ${total312Dist} dist.) no pueden superar el total declarado en 2.3 (${total311Pres} pres. / ${total311Dist} dist.).`
      );
    }

    if (areas311.length > 0 && horasReloj > 0 && total311 !== horasReloj) {
      errores.push(
        `La carga horaria total de 2.3 (${total311} hs) debe coincidir con las horas reloj declaradas en el plan (${horasReloj} hs).`
      );
    }

    if (total312 > 0 && !draft.ambitosFormacionPractica.trim()) {
      errores.push(
        'Debe especificar los ámbitos donde se desarrollan las actividades de formación práctica al declarar horas en la tabla 2.4.'
      );
    }

    const semTotalPres = this.nonNegativeInt(draft.horasSemanalTotalPresencial);
    const semTotalDist = this.nonNegativeInt(draft.horasSemanalTotalDistancia);
    const semPracPres = this.nonNegativeInt(draft.horasSemanalPracticaPresencial);
    const semPracDist = this.nonNegativeInt(draft.horasSemanalPracticaDistancia);

    if (semPracPres > semTotalPres) {
      errores.push(
        `La carga semanal práctica presencial (${semPracPres} hs) no puede superar la carga semanal total presencial (${semTotalPres} hs).`
      );
    }
    if (semPracDist > semTotalDist) {
      errores.push(
        `La carga semanal práctica a distancia (${semPracDist} hs) no puede superar la carga semanal total a distancia (${semTotalDist} hs).`
      );
    }
    if (horasReloj > 0 && semTotalPres + semTotalDist <= 0) {
      advertencias.push(
        'Se recomienda indicar la carga horaria semanal total mayor a 0 hs (obligatorio para guardar cuando el plan declara horas reloj).'
      );
    }

    return {
      areas311,
      areas312,
      total311Pres,
      total311Dist,
      total311,
      total312Pres,
      total312Dist,
      total312,
      semTotal: semTotalPres + semTotalDist,
      semPractica: semPracPres + semPracDist,
      errores,
      advertencias,
    };
  }

  guardarFichaPlanActivo(): void {
    const catalogoId = this.editandoId();
    const plan = this.planActivoDetalle();
    const draft = this.draftFichaActivo();
    if (!catalogoId || !plan || !plan.fichaEstandar || !draft || !this.puedeEditarFichaActiva()) {
      return;
    }

    const est = plan.fichaEstandar.estandar;
    const errores: string[] = [];

    // Construir respuestas 2.2 garantizando compatibilidad estricta con formaEvaluacionId
    const respuestas22: Respuesta22Dto[] = [];
    if (this.tieneSeccion22Activa(est)) {
      const grupos = this.getGrupos22Activos(est);
      let itemsSinResponder = 0;
      for (const g of grupos) {
        for (const it of g.items || []) {
          if (!it.id) continue;
          const validEscalas = new Set(
            this.getEscalasParaItem(est, it).map((e) => e.id!)
          );
          const seleccionadas = (draft.respuestas22[it.id] || []).filter((sid) =>
            validEscalas.has(sid)
          );
          if (est.tipoEvaluacion22 === 'ESCALA_UNICA') {
            if (seleccionadas.length === 0) {
              itemsSinResponder += 1;
            } else {
              respuestas22.push({
                estandarItemId: it.id,
                escalaEvaluacionId: seleccionadas[0],
              });
            }
          } else {
            for (const sid of seleccionadas) {
              respuestas22.push({
                estandarItemId: it.id,
                escalaEvaluacionId: sid,
              });
            }
          }
        }
      }
      if (est.tipoEvaluacion22 === 'ESCALA_UNICA' && itemsSinResponder > 0) {
        errores.push(
          `En la Pestaña 2 (Sección 2.2) faltan ${itemsSinResponder} ítem(s) por responder.`
        );
      } else if (est.tipoEvaluacion22 === 'MATRIZ_MULTIPLE' && grupos.some((g) => (g.items || []).length > 0) && respuestas22.length === 0) {
        errores.push(
          'En la Pestaña 2 (Sección 2.2) debe seleccionar al menos una opción.'
        );
      }
    }

    const resumen = this.calcularResumenCarga(plan, draft);
    errores.push(...resumen.errores);
    const horasReloj = plan.horasReloj ?? plan.fichaEstandar.asignaturaHorasReloj ?? 0;
    if (horasReloj > 0 && resumen.semTotal <= 0) {
      errores.push('La carga horaria semanal total debe ser mayor a 0 hs.');
    }

    if (errores.length > 0) {
      this.errorModal.set(errores.join(' '));
      return;
    }

    const cargasPorArea: CargaAreaDto[] = [];
    for (const a of resumen.areas311) {
      if (!a.id) continue;
      const c = draft.cargas[a.id];
      cargasPorArea.push({
        areaCargaHorariaId: a.id,
        horasTotalPresencial: this.nonNegativeInt(c?.horasTotalPresencial),
        horasTotalDistancia: this.nonNegativeInt(c?.horasTotalDistancia),
        horasPracticaPresencial: 0,
        horasPracticaDistancia: 0,
      });
    }
    for (const a of resumen.areas312) {
      if (!a.id) continue;
      const c = draft.cargas[a.id];
      cargasPorArea.push({
        areaCargaHorariaId: a.id,
        horasTotalPresencial: 0,
        horasTotalDistancia: 0,
        horasPracticaPresencial: this.nonNegativeInt(c?.horasPracticaPresencial),
        horasPracticaDistancia: this.nonNegativeInt(c?.horasPracticaDistancia),
      });
    }

    const request: GuardarFichaEstandarRequest = {
      respuestas22,
      cargasPorArea,
      resumenCarga: {
        ambitosFormacionPractica: draft.ambitosFormacionPractica.trim() || null,
        horasSemanalTotalPresencial: this.nonNegativeInt(draft.horasSemanalTotalPresencial),
        horasSemanalTotalDistancia: this.nonNegativeInt(draft.horasSemanalTotalDistancia),
        horasSemanalPracticaPresencial: this.nonNegativeInt(draft.horasSemanalPracticaPresencial),
        horasSemanalPracticaDistancia: this.nonNegativeInt(draft.horasSemanalPracticaDistancia),
      },
    };

    this.guardandoFicha.set(true);
    this.errorModal.set(null);
    this.successModal.set(null);

    this.catalogoService
      .guardarFichaPorPlan(catalogoId, plan.planEstudioId, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fichaActualizada) => {
          this.guardandoFicha.set(false);
          const det = this.actividadDetalle();
          if (det) {
            const planesAct = (det.planesAsociados || []).map((p) =>
              p.planEstudioId === plan.planEstudioId
                ? {
                    ...p,
                    fichaEstandar: fichaActualizada,
                    horasSemanales:
                      resumen.semTotal > 0 ? resumen.semTotal : p.horasSemanales,
                  }
                : p
            );
            this.actividadDetalle.set({
              ...det,
              planesAsociados: planesAct,
            });
          }
          this.fichaDrafts.update((all) => ({
            ...all,
            [plan.planEstudioId]: this.crearFichaDraftDesdeDto(fichaActualizada),
          }));
          this.successModal.set(
            `Ficha 2.2 / 2.3 / 2.4 guardada para ${plan.carreraSigla || plan.carreraNombre} — ${plan.planNombre}.`
          );
          this.cargarActividades();
        },
        error: (err) => {
          this.guardandoFicha.set(false);
          this.errorModal.set(
            err.error?.message || 'No se pudo guardar la ficha del estándar para este plan.'
          );
        },
      });
  }

  // ── Accesibilidad: sincronizar aria-invalid con :user-invalid ────────────

  syncAriaInvalid(event: Event, announce = false): void {
    const el = event.target as HTMLElement | null;
    if (!el || !el.matches('input, select, textarea')) return;
    let invalid = false;
    try {
      invalid = el.matches(':user-invalid');
    } catch {
      invalid = !(el as HTMLInputElement).validity?.valid;
    }

    const errorId = el.getAttribute('data-error');
    if (invalid) {
      el.setAttribute('aria-invalid', 'true');
      this.linkAriaDescribedBy(el, errorId, true);
      this.ariaFlagged.add(el);
      if (announce && errorId) {
        const msg = document.getElementById(errorId)?.textContent?.trim();
        if (msg) {
          this.scheduleAnnouncement(msg);
        }
      }
    } else if (this.ariaFlagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      this.linkAriaDescribedBy(el, errorId, false);
      this.ariaFlagged.delete(el);
    }
  }

  private linkAriaDescribedBy(el: HTMLElement, errorId: string | null, shown: boolean): void {
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) {
      el.setAttribute('aria-describedby', ids.join(' '));
    } else {
      el.removeAttribute('aria-describedby');
    }
  }

  private scheduleAnnouncement(text: string): void {
    if (this.announceTimer) clearTimeout(this.announceTimer);
    this.announcerText.set('');
    this.announceTimer = setTimeout(() => this.announcerText.set(text), 400);
  }

  // ── Etiquetas y Helpers ──────────────────────────────────────────────────

  etiquetaSituacion(val: string | null | undefined): string {
    const norm = (val || 'OBLIGATORIA').toUpperCase();
    return SITUACIONES_CURRICULARES.find((s) => s.value === norm)?.label ?? norm;
  }

  etiquetaSituacionCorta(val: string | null | undefined): string {
    const norm = (val || 'OBLIGATORIA').toUpperCase();
    if (norm === 'PPS') return 'PPS';
    if (norm === 'PROYECTO_INTEGRADOR') return 'Proy. Integrador';
    return SITUACIONES_CURRICULARES.find((s) => s.value === norm)?.label ?? norm;
  }

  etiquetaOrigenLab(origen: string | null | undefined): string {
    return origen === 'ESPACIO_FISICO' ? 'Espacio físico (Lab)' : 'Ámbito de práctica';
  }

  etiquetaTipoCategoria(cat: string | null | undefined): string {
    switch ((cat || '').toUpperCase()) {
      case 'INTERNO':
        return 'Interno';
      case 'EXTERNO':
        return 'Externo';
      case 'UNIDAD_DEMOSTRATIVA':
        return 'Unidad Demostrativa';
      case 'CAM':
        return 'CAM';
      case 'ESPACIO_FISICO':
        return 'Laboratorio';
      default:
        return cat || '—';
    }
  }

  etiquetaTipoSeccion22(tipo: string | null | undefined): string {
    switch (tipo) {
      case 'COMPETENCIAS':
        return 'Competencias';
      case 'EJES':
        return 'Ejes';
      case 'BLOQUES':
        return 'Bloques';
      default:
        return 'Contenidos y competencias';
    }
  }

  private normalizarSituacion(raw: string | null | undefined): SituacionCurricular {
    const norm = (raw || 'OBLIGATORIA').toUpperCase();
    const match = SITUACIONES_CURRICULARES.find((s) => s.value === norm);
    return match ? match.value : 'OBLIGATORIA';
  }

  private normalizarEstadoDictado(raw: string | null | undefined): EstadoDictadoCatalogo {
    const norm = (raw || 'ACTIVA').toUpperCase();
    if (norm === 'SOLO_EXAMENES_FINALES' || norm === 'INACTIVA') return norm;
    return 'ACTIVA';
  }

  private nonNegativeInt(val: string | number | null | undefined): number {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.trunc(n);
  }
}
