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
import { Auth } from '../../../core/auth/auth';
import {
  AreaCargaHorariaEstandar,
  EscalaEstandar,
  EstadoVigenciaEstandar,
  EstandarDetalle,
  EstandarResumen,
  FormaEvaluacion22,
  Grupo22Estandar,
  GrupoCcb21,
  GrupoPractica24,
  GuardarEstandarRequest,
  ModoSeccion311,
  ModoSeccion312,
  TipoEvaluacionEstandar22,
  TipoSeccionCargaHoraria,
  TipoSeccionEstandar22,
} from '../../../core/estandares/estandar.models';
import { EstandarService } from '../../../core/estandares/estandar.service';
import {
  CarreraResponse,
  EstructuraService,
} from '../../../core/estructura/estructura.service';
import { SubnavAcademicaComponent } from '../subnav-academica/subnav-academica.component';

export type TabEstandar = 'datos' | 'ccb21' | 'comp22' | 'carga23' | 'practica24';

interface TabConfig {
  key: TabEstandar;
  label: string;
  anexo: string;
}

interface ItemCcb21Draft {
  localKey: string;
  codigo: string;
  titulo: string;
  descripcion: string;
}

interface GrupoCcb21Draft {
  localKey: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  habilitado: boolean;
  horasMinimasCarrera: number | null;
  items: ItemCcb21Draft[];
  pegadoMasivo: string;
  mostrarPegado: boolean;
}

interface EscalaDraft {
  localKey: string;
  codigo: string;
  etiqueta: string;
  descripcionReferencia: string;
  esValorPorDefecto: boolean;
}

interface FormaEvaluacion22Draft {
  localKey: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  escalas: EscalaDraft[];
}

interface Item22Draft {
  localKey: string;
  enunciado: string;
  formaEvaluacionId: string | null;
  formaEvaluacionCodigo: string;
}

interface Grupo22Draft {
  localKey: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  habilitado: boolean;
  items: Item22Draft[];
  pegadoMasivo: string;
  mostrarPegado: boolean;
}

interface AreaDraft {
  localKey: string;
  codigo: string;
  nombre: string;
  habilitada: boolean;
  horasMinimasCarrera: number | null;
}

interface GrupoPractica24Draft {
  localKey: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  habilitado: boolean;
  items: AreaDraft[];
  pegadoMasivo: string;
  mostrarPegado: boolean;
}

interface EstadoSumaControl {
  estado: 'ok' | 'falta' | 'excede' | 'info';
  icono: string;
  texto: string;
}

const TABS_ESTANDAR: readonly TabConfig[] = [
  { key: 'datos', label: '1. Datos generales', anexo: 'Cabecera' },
  { key: 'ccb21', label: '2.1 CCB', anexo: 'Anexo I' },
  { key: 'comp22', label: '2.2 Competencias', anexo: 'Anexo I' },
  { key: 'carga23', label: '2.3 Carga horaria', anexo: 'Anexo II' },
  { key: 'practica24', label: '2.4 Formación práctica', anexo: 'Anexo III' },
];

@Component({
  selector: 'app-academica-estandares',
  standalone: true,
  imports: [CommonModule, FormsModule, SubnavAcademicaComponent],
  templateUrl: './academica-estandares.component.html',
  styleUrl: './academica-estandares.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaEstandaresComponent implements OnInit {
  private readonly estandarService = inject(EstandarService);
  private readonly estructura = inject(EstructuraService);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);

  private readonly editorDialog = viewChild<ElementRef<HTMLDialogElement>>('editorDialog');
  private readonly tabButtons = viewChild<ElementRef<HTMLElement>>('tablistRef');
  private keyCounter = 0;

  readonly tabs = TABS_ESTANDAR;

  // Listado y estado global
  readonly carreras = signal<CarreraResponse[]>([]);
  readonly estandares = signal<EstandarResumen[]>([]);
  readonly filtroCarreraId = signal('');
  readonly filtroEstado = signal<EstadoVigenciaEstandar | ''>('');
  readonly cargando = signal(false);
  readonly procesando = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  // Estado del diálogo editor
  readonly modalAbierto = signal(false);
  readonly editandoId = signal<string | null>(null);
  readonly soloLectura = signal(false);
  readonly tabActiva = signal<TabEstandar>('datos');
  readonly intentoGuardar = signal(false);
  readonly errorModal = signal<string | null>(null);
  readonly erroresPorTab = signal<Partial<Record<TabEstandar, string>>>({});
  readonly mostrarManual311 = signal(false);
  readonly mostrarManual312 = signal(false);
  readonly planesAsociadosDetalle = signal(0);

  // 1. Datos generales
  readonly draftCarreraId = signal('');
  readonly draftNombre = signal('');
  readonly draftDescripcion = signal('');
  readonly draftResolucion = signal('');
  readonly draftAnio = signal<number | null>(new Date().getFullYear());
  readonly draftEstado = signal<EstadoVigenciaEstandar>('VIGENTE');
  readonly draftObservaciones = signal('');

  // 2.1 CCB (Anexo I)
  readonly draftCcbOrganizadosPorGrupos = signal(false);
  readonly draftGruposCcb21 = signal<GrupoCcb21Draft[]>([]);

  // 2.2 Competencias y formas de evaluación (Anexo I)
  readonly draftDesarrolla22 = signal(true);
  readonly draftAgrupa22 = signal(true);
  readonly draftTipo22 = signal<TipoSeccionEstandar22>('COMPETENCIAS');
  readonly draftEval22 = signal<TipoEvaluacionEstandar22>('MATRIZ_MULTIPLE');
  readonly draftInstrucciones22 = signal('');
  readonly draftFormas22 = signal<FormaEvaluacion22Draft[]>([]);
  readonly draftGrupos22 = signal<Grupo22Draft[]>([]);

  // 2.3 Carga horaria mínima (Anexo II)
  readonly draftDuracionMinimaAnios = signal<number | null>(null);
  readonly draftHabilitar311 = signal(true);
  readonly draftModo311 = signal<ModoSeccion311>('AREAS_TEMATICAS');
  readonly draftHorasMinimasTotal311 = signal<number | null>(null);
  readonly draftAreas311 = signal<AreaDraft[]>([]);

  // 2.4 Formación práctica (Anexo III)
  readonly draftHabilitar312 = signal(true);
  readonly draftModo312 = signal<ModoSeccion312>('AREAS_PRACTICAS');
  readonly draftHorasMinimasTotal312 = signal<number | null>(null);
  readonly draftPracticaDistribuidaEnGrupos = signal(false);
  readonly draftGruposPractica24 = signal<GrupoPractica24Draft[]>([]);
  readonly draftAreas312 = signal<AreaDraft[]>([]);

  // Permisos
  readonly canManage = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA')
  );

  readonly carrerasGestionables = computed(() => {
    const all = this.carreras();
    if (this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA')) return all;
    const uaId = this.auth.currentSession?.user?.unidadAcademicaId;
    if (!uaId) return [];
    return all.filter((c) => c.unidadAcademicaId === uaId);
  });

  readonly canManageDetalle = computed(() => {
    const carreraId = this.draftCarreraId();
    if (!carreraId) return this.canManage();
    return this.puedeGestionarCarreraId(carreraId);
  });

  // Contadores y resúmenes reactivos
  readonly cantidadGruposCcbHabilitados = computed(
    () => this.draftGruposCcb21().filter((g) => g.habilitado).length
  );

  readonly cantidadItemsCcb = computed(() =>
    this.draftGruposCcb21()
      .filter((g) => g.habilitado)
      .reduce((acc, g) => acc + g.items.filter((it) => it.titulo.trim().length > 0).length, 0)
  );

  readonly cantidadItems22 = computed(() => {
    const grupos = this.draftGrupos22();
    const activos = this.draftAgrupa22() ? grupos.filter((g) => g.habilitado) : grupos;
    return activos.reduce(
      (acc, g) => acc + g.items.filter((it) => it.enunciado.trim().length > 0).length,
      0
    );
  });

  readonly usoFormasPorCodigo = computed(() => {
    const conteo: Record<string, number> = {};
    const grupos = this.draftGrupos22();
    const activos = this.draftAgrupa22() ? grupos.filter((g) => g.habilitado) : grupos;
    for (const g of activos) {
      for (const it of g.items) {
        if (it.formaEvaluacionCodigo) {
          conteo[it.formaEvaluacionCodigo] = (conteo[it.formaEvaluacionCodigo] || 0) + 1;
        }
      }
    }
    return conteo;
  });

  // Suma de control 2.3 (sincronizada en vivo desde 2.1 cuando ccbOrganizadosPorGrupos = true)
  readonly sumaHoras23 = computed(() => {
    if (this.draftCcbOrganizadosPorGrupos()) {
      return this.draftGruposCcb21()
        .filter((g) => g.habilitado)
        .reduce((acc, g) => acc + this.valorNumericoPositivo(g.horasMinimasCarrera), 0);
    }
    return this.draftAreas311()
      .filter((a) => a.habilitada)
      .reduce((acc, a) => acc + this.valorNumericoPositivo(a.horasMinimasCarrera), 0);
  });

  readonly tieneFilasHoras23 = computed(() =>
    this.draftCcbOrganizadosPorGrupos()
      ? this.draftGruposCcb21().some((g) => g.habilitado)
      : this.draftAreas311().some((a) => a.habilitada)
  );

  readonly estadoSuma23 = computed<EstadoSumaControl>(() =>
    this.evaluarSuma(this.sumaHoras23(), this.draftHorasMinimasTotal311(), this.tieneFilasHoras23())
  );

  // Suma de control 2.4
  readonly sumaHoras24 = computed(() => {
    if (this.draftPracticaDistribuidaEnGrupos()) {
      return this.draftGruposPractica24()
        .filter((g) => g.habilitado)
        .reduce(
          (acc, g) =>
            acc +
            g.items
              .filter((it) => it.habilitada)
              .reduce((s, it) => s + this.valorNumericoPositivo(it.horasMinimasCarrera), 0),
          0
        );
    }
    return this.draftAreas312()
      .filter((a) => a.habilitada)
      .reduce((acc, a) => acc + this.valorNumericoPositivo(a.horasMinimasCarrera), 0);
  });

  readonly tieneFilasHoras24 = computed(() =>
    this.draftPracticaDistribuidaEnGrupos()
      ? this.draftGruposPractica24().some((g) => g.habilitado && g.items.some((it) => it.habilitada))
      : this.draftAreas312().some((a) => a.habilitada)
  );

  readonly estadoSuma24 = computed<EstadoSumaControl>(() =>
    this.evaluarSuma(this.sumaHoras24(), this.draftHorasMinimasTotal312(), this.tieneFilasHoras24())
  );

  readonly cantidadItemsPractica24 = computed(() =>
    this.draftGruposPractica24()
      .filter((g) => g.habilitado)
      .reduce((acc, g) => acc + g.items.filter((it) => it.habilitada && it.nombre.trim().length > 0).length, 0)
  );

  readonly tabIndexActiva = computed(() =>
    Math.max(0, this.tabs.findIndex((t) => t.key === this.tabActiva()))
  );

  readonly puedeIrAnterior = computed(() => this.tabIndexActiva() > 0);
  readonly puedeIrSiguiente = computed(() => this.tabIndexActiva() < this.tabs.length - 1);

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
  }

  ngOnInit(): void {
    this.estructura
      .listarCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cs) => this.carreras.set(cs || []),
        error: () => this.errorMessage.set('No se pudo cargar la lista de carreras.'),
      });
    this.cargarEstandares();
  }

  private nextKey(prefix: string): string {
    this.keyCounter += 1;
    return `${prefix}-${this.keyCounter}`;
  }

  private puedeGestionarCarreraId(carreraId: string): boolean {
    if (this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA')) return true;
    if (!this.auth.hasRole('DIRECTOR_ESCUELA')) return false;
    const uaId = this.auth.currentSession?.user?.unidadAcademicaId;
    if (!uaId) return false;
    const carrera = this.carreras().find((c) => c.id === carreraId);
    return carrera?.unidadAcademicaId === uaId;
  }

  canManageEstandar(estandar: EstandarResumen): boolean {
    return this.puedeGestionarCarreraId(estandar.carreraId);
  }

  cargarEstandares(): void {
    this.cargando.set(true);
    this.estandarService
      .listar(this.filtroCarreraId() || undefined, this.filtroEstado() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.estandares.set(res || []);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.errorMessage.set(err.error?.message || 'Error al cargar los estándares.');
        },
      });
  }

  abrirNuevo(): void {
    const gestionables = this.carrerasGestionables();
    const carreraPre =
      this.filtroCarreraId() || (gestionables.length === 1 ? gestionables[0].id : '');
    this.editandoId.set(null);
    this.soloLectura.set(false);
    this.planesAsociadosDetalle.set(0);
    this.tabActiva.set('datos');
    this.intentoGuardar.set(false);
    this.errorModal.set(null);
    this.erroresPorTab.set({});
    this.mostrarManual311.set(false);
    this.mostrarManual312.set(false);

    this.draftCarreraId.set(carreraPre);
    this.draftNombre.set('');
    this.draftDescripcion.set('');
    this.draftResolucion.set('');
    this.draftAnio.set(new Date().getFullYear());
    this.draftEstado.set('VIGENTE');
    this.draftObservaciones.set('');

    this.draftCcbOrganizadosPorGrupos.set(false);
    this.draftGruposCcb21.set([]);

    this.draftDesarrolla22.set(true);
    this.draftAgrupa22.set(true);
    this.draftTipo22.set('COMPETENCIAS');
    this.draftEval22.set('MATRIZ_MULTIPLE');
    this.draftInstrucciones22.set(
      'Seleccione para cada contenido, competencia o eje la valoración correspondiente según la escala definida.'
    );
    this.draftFormas22.set([]);
    this.draftGrupos22.set([]);

    this.draftDuracionMinimaAnios.set(null);
    this.draftHabilitar311.set(true);
    this.draftModo311.set('BLOQUES_CURRICULARES');
    this.draftHorasMinimasTotal311.set(null);
    this.draftAreas311.set([]);

    this.draftHabilitar312.set(true);
    this.draftModo312.set('MODALIDADES_PRACTICAS');
    this.draftHorasMinimasTotal312.set(null);
    this.draftPracticaDistribuidaEnGrupos.set(false);
    this.draftGruposPractica24.set([]);
    this.draftAreas312.set([]);

    this.modalAbierto.set(true);
  }

  abrirDetalle(id: string): void {
    this.procesando.set(true);
    this.errorMessage.set(null);
    this.estandarService
      .obtenerDetalle(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (det) => {
          this.procesando.set(false);
          this.cargarDraftDesdeDetalle(det);
          this.modalAbierto.set(true);
        },
        error: (err) => {
          this.procesando.set(false);
          this.errorMessage.set(err.error?.message || 'No se pudo cargar el detalle del estándar.');
        },
      });
  }

  private cargarDraftDesdeDetalle(det: EstandarDetalle): void {
    this.editandoId.set(det.id);
    this.planesAsociadosDetalle.set(det.planesAsociados ?? 0);
    this.soloLectura.set(!this.puedeGestionarCarreraId(det.carreraId) || !det.editable);
    this.tabActiva.set('datos');
    this.intentoGuardar.set(false);
    this.errorModal.set(null);
    this.erroresPorTab.set({});

    // 1. Datos generales
    this.draftCarreraId.set(det.carreraId);
    this.draftNombre.set(det.nombre || '');
    this.draftDescripcion.set(det.descripcion || '');
    this.draftResolucion.set(det.resolucionMinisterial || '');
    this.draftAnio.set(det.anioVigencia ?? null);
    this.draftEstado.set(det.estadoVigencia);
    this.draftObservaciones.set(det.observaciones || '');

    // 2.1 CCB
    const ccbPorGrupos = !!det.ccbOrganizadosPorGrupos;
    this.draftCcbOrganizadosPorGrupos.set(ccbPorGrupos);
    this.draftGruposCcb21.set(
      (det.gruposCcb21 || []).map((g: GrupoCcb21) => ({
        localKey: this.nextKey('ccb'),
        codigo: g.codigo || '',
        titulo: g.titulo || '',
        descripcion: g.descripcion || '',
        habilitado: g.habilitado !== false,
        horasMinimasCarrera: g.horasMinimasCarrera ?? null,
        items: (g.items || []).map((it) => ({
          localKey: this.nextKey('ccbit'),
          codigo: it.codigo || '',
          titulo: it.titulo || '',
          descripcion: it.descripcion || '',
        })),
        pegadoMasivo: '',
        mostrarPegado: false,
      }))
    );

    // 2.2 Competencias y formas de evaluación
    const desarrolla =
      det.desarrollaCompetencias22 !== undefined
        ? !!det.desarrollaCompetencias22
        : det.tipoSeccion22 !== 'NINGUNA';
    const agrupa = det.agrupaCompetencias22 !== false;
    this.draftDesarrolla22.set(desarrolla);
    this.draftAgrupa22.set(agrupa);
    this.draftTipo22.set(
      desarrolla && det.tipoSeccion22 !== 'NINGUNA' ? det.tipoSeccion22 : 'COMPETENCIAS'
    );
    this.draftEval22.set(
      desarrolla && det.tipoEvaluacion22 !== 'NINGUNA' ? det.tipoEvaluacion22 : 'MATRIZ_MULTIPLE'
    );
    this.draftInstrucciones22.set(det.instrucciones22 || '');

    const codigosUsados = new Set<string>();
    const idToCodigo = new Map<string, string>();
    let formasCargadas: FormaEvaluacion22Draft[] = (det.formasEvaluacion22 || []).map(
      (f: FormaEvaluacion22) => {
        const codigoExplicito = f.codigo?.trim();
        const codigoFinal = this.generarCodigoUnico(
          codigoExplicito || f.nombre || 'FORMA',
          codigosUsados,
          codigoExplicito ? 60 : 50
        );
        if (f.id) idToCodigo.set(f.id, codigoFinal);
        const escalasDeForma =
          f.escalas && f.escalas.length > 0
            ? f.escalas
            : (det.escalas || []).filter(
                (e: EscalaEstandar) =>
                  (e.formaEvaluacionId && f.id && e.formaEvaluacionId === f.id) ||
                  (e.formaEvaluacionCodigo &&
                    this.normalizarCodigo(e.formaEvaluacionCodigo, 60) === codigoFinal)
              );
        return {
          localKey: this.nextKey('frm'),
          codigo: codigoFinal,
          nombre: f.nombre || '',
          descripcion: f.descripcion || '',
          escalas: escalasDeForma.map((e) => ({
            localKey: this.nextKey('esc'),
            codigo: e.codigo || '',
            etiqueta: e.etiqueta || '',
            descripcionReferencia: e.descripcionReferencia || '',
            esValorPorDefecto: !!e.esValorPorDefecto,
          })),
        };
      }
    );

    // Compatibilidad con estándares previos (escalas globales legacy sin formaEvaluacionId)
    const escalasLegacy = (det.escalas || []).filter((e) => !e.formaEvaluacionId);
    if (desarrolla && formasCargadas.length === 0 && escalasLegacy.length > 0) {
      formasCargadas = [
        {
          localKey: this.nextKey('frm'),
          codigo: 'ESCALA_GENERAL',
          nombre:
            det.tipoEvaluacion22 === 'ESCALA_UNICA'
              ? 'Escala única general'
              : 'Matriz de niveles general',
          descripcion: 'Escala migrada del esquema anterior',
          escalas: escalasLegacy.map((e) => ({
            localKey: this.nextKey('esc'),
            codigo: e.codigo || '',
            etiqueta: e.etiqueta || '',
            descripcionReferencia: e.descripcionReferencia || '',
            esValorPorDefecto: !!e.esValorPorDefecto,
          })),
        },
      ];
    }
    this.draftFormas22.set(formasCargadas);

    const formaFallback = formasCargadas.length === 1 ? formasCargadas[0].codigo : '';
    const mapearItem22 = (i: {
      enunciado: string;
      formaEvaluacionId?: string | null;
      formaEvaluacionCodigo?: string | null;
    }): Item22Draft => {
      let fCod = '';
      if (i.formaEvaluacionCodigo) {
        const norm = this.normalizarCodigo(i.formaEvaluacionCodigo, 60);
        const match = formasCargadas.find(
          (f) => f.codigo === norm || this.normalizarCodigo(f.codigo, 60) === norm
        );
        fCod = match ? match.codigo : i.formaEvaluacionCodigo;
      } else if (i.formaEvaluacionId && idToCodigo.has(i.formaEvaluacionId)) {
        fCod = idToCodigo.get(i.formaEvaluacionId) || '';
      } else {
        fCod = formaFallback;
      }
      return {
        localKey: this.nextKey('it22'),
        enunciado: i.enunciado || '',
        formaEvaluacionId: i.formaEvaluacionId ?? null,
        formaEvaluacionCodigo: fCod,
      };
    };

    const gruposCargados: Grupo22Draft[] = (det.grupos22 || []).map((g: Grupo22Estandar) => ({
      localKey: this.nextKey('g22'),
      codigo: g.codigo || '',
      titulo: g.titulo || '',
      descripcion: g.descripcion || '',
      habilitado: g.habilitado !== false,
      items: (g.items || []).map(mapearItem22),
      pegadoMasivo: '',
      mostrarPegado: false,
    }));

    if (desarrolla && !agrupa && (gruposCargados.length === 0 || gruposCargados.length > 1)) {
      const itemsConsolidados = gruposCargados.flatMap((g) => g.items);
      this.draftGrupos22.set([
        {
          localKey: this.nextKey('g22'),
          codigo: 'GRUPO_UNICO',
          titulo: 'Grupo único',
          descripcion: '',
          habilitado: true,
          items:
            itemsConsolidados.length > 0
              ? itemsConsolidados
              : [
                  {
                    localKey: this.nextKey('it22'),
                    enunciado: '',
                    formaEvaluacionId: null,
                    formaEvaluacionCodigo: formaFallback,
                  },
                ],
          pegadoMasivo: '',
          mostrarPegado: false,
        },
      ]);
    } else {
      this.draftGrupos22.set(gruposCargados);
    }

    // 2.3 Carga horaria (Anexo II)
    this.draftDuracionMinimaAnios.set(det.duracionMinimaAnios ?? null);
    this.draftHabilitar311.set(det.habilitar311 !== false);
    this.draftModo311.set(
      det.modo311 || (det.tipoSeccion22 === 'EJES' ? 'BLOQUES_CURRICULARES' : 'AREAS_TEMATICAS')
    );
    this.draftHorasMinimasTotal311.set(det.horasMinimasTotal311 ?? null);
    const todasAreas = det.areasCargaHoraria || [];
    const areas311Legacy = todasAreas
      .filter(
        (a: AreaCargaHorariaEstandar) =>
          (a.tipoSeccion || 'CARGA_TOTAL_311') === 'CARGA_TOTAL_311' && !a.ccbGrupoId
      )
      .map((a) => ({
        localKey: this.nextKey('a311'),
        codigo: a.codigo || '',
        nombre: a.nombre || '',
        habilitada: a.habilitada !== false,
        horasMinimasCarrera: a.horasMinimasCarrera ?? null,
      }));
    this.draftAreas311.set(areas311Legacy);
    this.mostrarManual311.set(!ccbPorGrupos && areas311Legacy.length > 0);

    // 2.4 Formación práctica (Anexo III)
    const practicaPorGrupos = !!det.practicaDistribuidaEnGrupos;
    this.draftHabilitar312.set(det.habilitar312 !== false);
    this.draftModo312.set(
      det.modo312 || (det.tipoSeccion22 === 'EJES' ? 'MODALIDADES_PRACTICAS' : 'AREAS_PRACTICAS')
    );
    this.draftHorasMinimasTotal312.set(det.horasMinimasTotal312 ?? null);
    this.draftPracticaDistribuidaEnGrupos.set(practicaPorGrupos);
    this.draftGruposPractica24.set(
      (det.gruposPractica24 || []).map((g: GrupoPractica24) => ({
        localKey: this.nextKey('gp24'),
        codigo: g.codigo || '',
        titulo: g.titulo || '',
        descripcion: g.descripcion || '',
        habilitado: g.habilitado !== false,
        items: (g.items || []).map((a) => ({
          localKey: this.nextKey('it24'),
          codigo: a.codigo || '',
          nombre: a.etiquetaPractica || a.nombre || '',
          habilitada: a.habilitada !== false,
          horasMinimasCarrera: a.horasMinimasCarrera ?? null,
        })),
        pegadoMasivo: '',
        mostrarPegado: false,
      }))
    );
    const areas312Legacy = todasAreas
      .filter((a: AreaCargaHorariaEstandar) => a.tipoSeccion === 'PRACTICA_312' && !a.practicaGrupo24Id)
      .map((a) => ({
        localKey: this.nextKey('a312'),
        codigo: a.codigo || '',
        nombre: a.etiquetaPractica || a.nombre || '',
        habilitada: a.habilitada !== false,
        horasMinimasCarrera: a.horasMinimasCarrera ?? null,
      }));
    this.draftAreas312.set(areas312Legacy);
    this.mostrarManual312.set(!practicaPorGrupos && areas312Legacy.length > 0);
  }

  cerrarModal(): void {
    const dialogEl = this.editorDialog()?.nativeElement;
    if (dialogEl?.open) {
      dialogEl.close();
    }
    this.modalAbierto.set(false);
    this.editandoId.set(null);
    this.errorModal.set(null);
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.cerrarModal();
  }

  // Navegación accesible de tabs (roving tabindex + Arrow keys + Home/End + beforematch)
  irATab(key: TabEstandar, moverFoco = false): void {
    this.tabActiva.set(key);
    queueMicrotask(() => {
      const container = this.tabButtons()?.nativeElement;
      const btn = container?.querySelector<HTMLButtonElement>(`#est-tab-${key}`);
      btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (moverFoco) {
        btn?.focus();
      }
    });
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
    this.irATab(this.tabs[nextIdx].key, true);
  }

  irTabAnterior(): void {
    const idx = this.tabIndexActiva();
    if (idx > 0) this.irATab(this.tabs[idx - 1].key);
  }

  irTabSiguiente(): void {
    const idx = this.tabIndexActiva();
    if (idx < this.tabs.length - 1) this.irATab(this.tabs[idx + 1].key);
  }

  badgeTab(key: TabEstandar): string | null {
    switch (key) {
      case 'datos':
        return this.draftResolucion().trim() ? 'RM' : null;
      case 'ccb21':
        return this.draftCcbOrganizadosPorGrupos()
          ? `${this.cantidadGruposCcbHabilitados()} gr.`
          : 'Sin gr.';
      case 'comp22':
        return this.draftDesarrolla22() ? `${this.cantidadItems22()} ít.` : 'No aplica';
      case 'carga23': {
        const total = this.draftHorasMinimasTotal311();
        return total && total > 0 ? `${total} hs` : null;
      }
      case 'practica24': {
        const total = this.draftHorasMinimasTotal312();
        return total && total > 0 ? `${total} hs` : null;
      }
    }
  }

  // ── 2.1 CCB (Anexo I) ───────────────────────────────────────────────────────
  onToggleCcbPorGrupos(checked: boolean): void {
    this.draftCcbOrganizadosPorGrupos.set(checked);
    if (checked && this.draftGruposCcb21().length === 0) {
      this.agregarGrupoCcb();
    }
  }

  cargarPlantillaCcb(): void {
    const base = ['Formación Básica', 'Formación Aplicada', 'Formación Profesional'];
    this.draftGruposCcb21.set(
      base.map((titulo) => ({
        localKey: this.nextKey('ccb'),
        codigo: this.normalizarCodigo(titulo, 50),
        titulo,
        descripcion: '',
        habilitado: true,
        horasMinimasCarrera: null,
        items: [
          { localKey: this.nextKey('ccbit'), codigo: '', titulo: '', descripcion: '' },
        ],
        pegadoMasivo: '',
        mostrarPegado: false,
      }))
    );
  }

  agregarGrupoCcb(): void {
    this.draftGruposCcb21.update((list) => [
      ...list,
      {
        localKey: this.nextKey('ccb'),
        codigo: '',
        titulo: '',
        descripcion: '',
        habilitado: true,
        horasMinimasCarrera: null,
        items: [{ localKey: this.nextKey('ccbit'), codigo: '', titulo: '', descripcion: '' }],
        pegadoMasivo: '',
        mostrarPegado: false,
      },
    ]);
  }

  eliminarGrupoCcb(localKey: string): void {
    this.draftGruposCcb21.update((list) => list.filter((g) => g.localKey !== localKey));
  }

  actualizarGrupoCcb(localKey: string, patch: Partial<GrupoCcb21Draft>): void {
    this.draftGruposCcb21.update((list) =>
      list.map((g) => (g.localKey === localKey ? { ...g, ...patch } : g))
    );
  }

  actualizarHorasGrupoCcb(localKey: string, val: number | string | null): void {
    const parsed = this.parseNumeroNullable(val);
    this.actualizarGrupoCcb(localKey, { horasMinimasCarrera: parsed });
  }

  agregarItemCcb(grupoKey: string): void {
    this.draftGruposCcb21.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: [
                ...g.items,
                { localKey: this.nextKey('ccbit'), codigo: '', titulo: '', descripcion: '' },
              ],
            }
          : g
      )
    );
  }

  actualizarItemCcb(grupoKey: string, itemKey: string, patch: Partial<ItemCcb21Draft>): void {
    this.draftGruposCcb21.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: g.items.map((it) => (it.localKey === itemKey ? { ...it, ...patch } : it)),
            }
          : g
      )
    );
  }

  eliminarItemCcb(grupoKey: string, itemKey: string): void {
    this.draftGruposCcb21.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? { ...g, items: g.items.filter((it) => it.localKey !== itemKey) }
          : g
      )
    );
  }

  aplicarPegadoMasivoCcb(grupoKey: string): void {
    this.draftGruposCcb21.update((list) =>
      list.map((g) => {
        if (g.localKey !== grupoKey) return g;
        const lines = this.separarLineas(g.pegadoMasivo);
        if (lines.length === 0) return g;
        const existentes = g.items.filter((it) => it.titulo.trim().length > 0);
        const nuevos: ItemCcb21Draft[] = lines.map((titulo) => ({
          localKey: this.nextKey('ccbit'),
          codigo: '',
          titulo,
          descripcion: '',
        }));
        return {
          ...g,
          items: [...existentes, ...nuevos],
          pegadoMasivo: '',
          mostrarPegado: false,
        };
      })
    );
  }

  contarItemsCcbGrupo(g: GrupoCcb21Draft): number {
    return g.items.filter((it) => it.titulo.trim().length > 0).length;
  }

  // ── 2.2 Competencias y Formas de Evaluación (Anexo I) ───────────────────────
  onToggleDesarrolla22(checked: boolean): void {
    this.draftDesarrolla22.set(checked);
    if (checked && this.draftTipo22() === 'NINGUNA') {
      this.draftTipo22.set('COMPETENCIAS');
    }
    if (checked && this.draftEval22() === 'NINGUNA') {
      this.draftEval22.set('MATRIZ_MULTIPLE');
    }
    if (checked && this.draftGrupos22().length === 0) {
      this.draftGrupos22.set([this.crearGrupo22Vacio(!this.draftAgrupa22())]);
    }
  }

  onChangeAgrupa22(agrupar: boolean): void {
    if (this.draftAgrupa22() === agrupar) return;
    const actuales = this.draftGrupos22();
    const formaDefault = this.draftFormas22().length === 1 ? this.draftFormas22()[0].codigo : '';
    if (!agrupar) {
      const itemsTodos = actuales.flatMap((g) => g.items);
      this.draftGrupos22.set([
        {
          localKey: this.nextKey('g22'),
          codigo: 'GRUPO_UNICO',
          titulo: 'Grupo único',
          descripcion: '',
          habilitado: true,
          items:
            itemsTodos.length > 0
              ? itemsTodos
              : [
                  {
                    localKey: this.nextKey('it22'),
                    enunciado: '',
                    formaEvaluacionId: null,
                    formaEvaluacionCodigo: formaDefault,
                  },
                ],
          pegadoMasivo: '',
          mostrarPegado: false,
        },
      ]);
    } else {
      const primero = actuales[0];
      if (primero && primero.codigo === 'GRUPO_UNICO') {
        this.draftGrupos22.set([
          { ...primero, codigo: '', titulo: 'Bloque principal' },
          ...actuales.slice(1),
        ]);
      } else if (actuales.length === 0) {
        this.draftGrupos22.set([this.crearGrupo22Vacio(false)]);
      }
    }
    this.draftAgrupa22.set(agrupar);
  }

  private crearGrupo22Vacio(esUnico: boolean): Grupo22Draft {
    const formaDefault = this.draftFormas22().length === 1 ? this.draftFormas22()[0].codigo : '';
    return {
      localKey: this.nextKey('g22'),
      codigo: esUnico ? 'GRUPO_UNICO' : '',
      titulo: esUnico ? 'Grupo único' : '',
      descripcion: '',
      habilitado: true,
      items: [
        {
          localKey: this.nextKey('it22'),
          enunciado: '',
          formaEvaluacionId: null,
          formaEvaluacionCodigo: formaDefault,
        },
      ],
      pegadoMasivo: '',
      mostrarPegado: false,
    };
  }

  private agregarFormaConEscalas(
    codigoBase: string,
    nombre: string,
    descripcion: string,
    escalas: Array<{ codigo: string; etiqueta: string; descripcionReferencia: string; esValorPorDefecto: boolean }>
  ): void {
    const actuales = this.draftFormas22();
    const usados = new Set(actuales.map((f) => f.codigo));
    const codigo = this.generarCodigoUnico(codigoBase, usados);
    const nueva: FormaEvaluacion22Draft = {
      localKey: this.nextKey('frm'),
      codigo,
      nombre,
      descripcion,
      escalas: escalas.map((e) => ({
        localKey: this.nextKey('esc'),
        codigo: e.codigo,
        etiqueta: e.etiqueta,
        descripcionReferencia: e.descripcionReferencia,
        esValorPorDefecto: e.esValorPorDefecto,
      })),
    };
    const eraVacio = actuales.length === 0;
    this.draftFormas22.set([...actuales, nueva]);
    if (eraVacio) {
      this.asignarFormaSiVaciaATodos(codigo);
    }
  }

  agregarPlantillaProfundidad(): void {
    this.agregarFormaConEscalas(
      'PROFUNDIDAD_NBMA',
      'Grado de profundidad (Ninguno / Bajo / Medio / Alto)',
      'Evalúa el grado de profundidad con el que la actividad aborda el criterio.',
      [
        {
          codigo: 'NINGUNO',
          etiqueta: 'Ninguno',
          descripcionReferencia: 'La actividad curricular no aborda este criterio.',
          esValorPorDefecto: true,
        },
        {
          codigo: 'BAJO',
          etiqueta: 'Bajo',
          descripcionReferencia: 'Nivel introductorio o inicial.',
          esValorPorDefecto: false,
        },
        {
          codigo: 'MEDIO',
          etiqueta: 'Medio',
          descripcionReferencia: 'Nivel intermedio de aplicación.',
          esValorPorDefecto: false,
        },
        {
          codigo: 'ALTO',
          etiqueta: 'Alto',
          descripcionReferencia: 'Nivel avanzado o integrador.',
          esValorPorDefecto: false,
        },
      ]
    );
  }

  agregarPlantillaDominio(): void {
    this.agregarFormaConEscalas(
      'DOMINIO_OARE',
      'Niveles de dominio (Observa / Aprende / Resuelve / Ejecuta)',
      'Niveles de desempeño esperados para competencias o habilidades prácticas.',
      [
        {
          codigo: 'OBSERVA',
          etiqueta: 'Observa',
          descripcionReferencia: 'El alumno observa actividades demostrativas relacionadas.',
          esValorPorDefecto: false,
        },
        {
          codigo: 'APRENDE',
          etiqueta: 'Aprende',
          descripcionReferencia: 'El alumno aprende los fundamentos teóricos relacionados.',
          esValorPorDefecto: false,
        },
        {
          codigo: 'RESUELVE',
          etiqueta: 'Resuelve',
          descripcionReferencia: 'El alumno resuelve problemas teórico-prácticos relacionados.',
          esValorPorDefecto: false,
        },
        {
          codigo: 'EJECUTA',
          etiqueta: 'Ejecuta',
          descripcionReferencia: 'El alumno ejecuta, al menos una vez, las acciones relacionadas.',
          esValorPorDefecto: false,
        },
      ]
    );
  }

  agregarFormaPersonalizada(): void {
    this.agregarFormaConEscalas('FORMA_EVALUACION', '', '', [
      { codigo: '', etiqueta: '', descripcionReferencia: '', esValorPorDefecto: false },
    ]);
  }

  private asignarFormaSiVaciaATodos(codigo: string): void {
    this.draftGrupos22.update((grupos) =>
      grupos.map((g) => ({
        ...g,
        items: g.items.map((it) =>
          it.formaEvaluacionCodigo ? it : { ...it, formaEvaluacionCodigo: codigo }
        ),
      }))
    );
  }

  actualizarForma22(localKey: string, patch: Partial<FormaEvaluacion22Draft>): void {
    this.draftFormas22.update((list) =>
      list.map((f) => (f.localKey === localKey ? { ...f, ...patch } : f))
    );
  }

  eliminarForma22(forma: FormaEvaluacion22Draft): void {
    const usos = this.usoFormasPorCodigo()[forma.codigo] || 0;
    if (usos > 0) {
      const ok = window.confirm(
        `Hay ${usos} ítem(s) usando la forma "${forma.nombre || forma.codigo}". Al eliminarla deberá reasignar esos ítems a otra forma. ¿Continuar?`
      );
      if (!ok) return;
    }
    const restantes = this.draftFormas22().filter((f) => f.localKey !== forma.localKey);
    this.draftFormas22.set(restantes);
    const reemplazo = restantes.length === 1 ? restantes[0].codigo : '';
    this.draftGrupos22.update((grupos) =>
      grupos.map((g) => ({
        ...g,
        items: g.items.map((it) =>
          it.formaEvaluacionCodigo === forma.codigo
            ? { ...it, formaEvaluacionCodigo: reemplazo, formaEvaluacionId: null }
            : it
        ),
      }))
    );
  }

  agregarEscalaAForma(formaKey: string): void {
    this.draftFormas22.update((list) =>
      list.map((f) =>
        f.localKey === formaKey
          ? {
              ...f,
              escalas: [
                ...f.escalas,
                {
                  localKey: this.nextKey('esc'),
                  codigo: '',
                  etiqueta: '',
                  descripcionReferencia: '',
                  esValorPorDefecto: false,
                },
              ],
            }
          : f
      )
    );
  }

  actualizarEscalaDeForma(
    formaKey: string,
    escalaKey: string,
    patch: Partial<EscalaDraft>
  ): void {
    this.draftFormas22.update((list) =>
      list.map((f) => {
        if (f.localKey !== formaKey) return f;
        return {
          ...f,
          escalas: f.escalas.map((e) => {
            if (patch.esValorPorDefecto === true) {
              return e.localKey === escalaKey
                ? { ...e, ...patch, esValorPorDefecto: true }
                : { ...e, esValorPorDefecto: false };
            }
            return e.localKey === escalaKey ? { ...e, ...patch } : e;
          }),
        };
      })
    );
  }

  eliminarEscalaDeForma(formaKey: string, escalaKey: string): void {
    this.draftFormas22.update((list) =>
      list.map((f) =>
        f.localKey === formaKey
          ? { ...f, escalas: f.escalas.filter((e) => e.localKey !== escalaKey) }
          : f
      )
    );
  }

  agregarGrupo22(): void {
    this.draftGrupos22.update((list) => [...list, this.crearGrupo22Vacio(false)]);
  }

  eliminarGrupo22(localKey: string): void {
    this.draftGrupos22.update((list) => list.filter((g) => g.localKey !== localKey));
  }

  actualizarGrupo22(localKey: string, patch: Partial<Grupo22Draft>): void {
    this.draftGrupos22.update((list) =>
      list.map((g) => (g.localKey === localKey ? { ...g, ...patch } : g))
    );
  }

  agregarItem22(grupoKey: string): void {
    const formaDefault = this.draftFormas22().length === 1 ? this.draftFormas22()[0].codigo : '';
    this.draftGrupos22.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: [
                ...g.items,
                {
                  localKey: this.nextKey('it22'),
                  enunciado: '',
                  formaEvaluacionId: null,
                  formaEvaluacionCodigo: formaDefault,
                },
              ],
            }
          : g
      )
    );
  }

  actualizarItem22(grupoKey: string, itemKey: string, patch: Partial<Item22Draft>): void {
    this.draftGrupos22.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: g.items.map((it) => (it.localKey === itemKey ? { ...it, ...patch } : it)),
            }
          : g
      )
    );
  }

  eliminarItem22(grupoKey: string, itemKey: string): void {
    this.draftGrupos22.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? { ...g, items: g.items.filter((it) => it.localKey !== itemKey) }
          : g
      )
    );
  }

  aplicarFormaATodoGrupo22(grupoKey: string, formaCodigo: string): void {
    if (!formaCodigo) return;
    this.draftGrupos22.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: g.items.map((it) => ({
                ...it,
                formaEvaluacionCodigo: formaCodigo,
                formaEvaluacionId: null,
              })),
            }
          : g
      )
    );
  }

  aplicarPegadoMasivo22(grupoKey: string): void {
    const formaDefault = this.draftFormas22().length === 1 ? this.draftFormas22()[0].codigo : '';
    this.draftGrupos22.update((list) =>
      list.map((g) => {
        if (g.localKey !== grupoKey) return g;
        const lines = this.separarLineas(g.pegadoMasivo);
        if (lines.length === 0) return g;
        const existentes = g.items.filter((it) => it.enunciado.trim().length > 0);
        const nuevos: Item22Draft[] = lines.map((enunciado) => ({
          localKey: this.nextKey('it22'),
          enunciado,
          formaEvaluacionId: null,
          formaEvaluacionCodigo: formaDefault,
        }));
        return {
          ...g,
          items: [...existentes, ...nuevos],
          pegadoMasivo: '',
          mostrarPegado: false,
        };
      })
    );
  }

  // ── 2.3 Filas manuales legacy (solo cuando 2.1 no usa grupos) ───────────────
  agregarArea311(): void {
    this.mostrarManual311.set(true);
    this.draftAreas311.update((list) => [
      ...list,
      {
        localKey: this.nextKey('a311'),
        codigo: '',
        nombre: '',
        habilitada: true,
        horasMinimasCarrera: null,
      },
    ]);
  }

  actualizarArea311(localKey: string, patch: Partial<AreaDraft>): void {
    this.draftAreas311.update((list) =>
      list.map((a) => (a.localKey === localKey ? { ...a, ...patch } : a))
    );
  }

  eliminarArea311(localKey: string): void {
    this.draftAreas311.update((list) => list.filter((a) => a.localKey !== localKey));
  }

  // ── 2.4 Formación Práctica (Anexo III) ──────────────────────────────────────
  onTogglePracticaPorGrupos(checked: boolean): void {
    this.draftPracticaDistribuidaEnGrupos.set(checked);
    if (checked && this.draftGruposPractica24().length === 0) {
      this.agregarGrupoPractica24();
    }
  }

  cargarPlantillaPractica24(): void {
    this.draftGruposPractica24.set([
      {
        localKey: this.nextKey('gp24'),
        codigo: 'MODALIDADES_PRACTICAS',
        titulo: 'Modalidades de formación práctica',
        descripcion: 'Intensidad mínima por tipo de instancia práctica supervisada.',
        habilitado: true,
        items: [
          {
            localKey: this.nextKey('it24'),
            codigo: 'INSTANCIAS_SUPERVISADAS_PRACTICA',
            nombre: 'Instancias supervisadas de formación práctica (aula, laboratorios, campo u otros)',
            habilitada: true,
            horasMinimasCarrera: null,
          },
          {
            localKey: this.nextKey('it24'),
            codigo: 'PROYECTO_INTEGRADOR',
            nombre: 'Proyecto integrador',
            habilitada: true,
            horasMinimasCarrera: null,
          },
          {
            localKey: this.nextKey('it24'),
            codigo: 'PRACTICA_PROFESIONAL_SUPERVISADA',
            nombre: 'Práctica profesional supervisada',
            habilitada: true,
            horasMinimasCarrera: null,
          },
        ],
        pegadoMasivo: '',
        mostrarPegado: false,
      },
    ]);
  }

  agregarGrupoPractica24(): void {
    this.draftGruposPractica24.update((list) => [
      ...list,
      {
        localKey: this.nextKey('gp24'),
        codigo: '',
        titulo: '',
        descripcion: '',
        habilitado: true,
        items: [
          {
            localKey: this.nextKey('it24'),
            codigo: '',
            nombre: '',
            habilitada: true,
            horasMinimasCarrera: null,
          },
        ],
        pegadoMasivo: '',
        mostrarPegado: false,
      },
    ]);
  }

  eliminarGrupoPractica24(localKey: string): void {
    this.draftGruposPractica24.update((list) => list.filter((g) => g.localKey !== localKey));
  }

  actualizarGrupoPractica24(localKey: string, patch: Partial<GrupoPractica24Draft>): void {
    this.draftGruposPractica24.update((list) =>
      list.map((g) => (g.localKey === localKey ? { ...g, ...patch } : g))
    );
  }

  agregarItemPractica24(grupoKey: string): void {
    this.draftGruposPractica24.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: [
                ...g.items,
                {
                  localKey: this.nextKey('it24'),
                  codigo: '',
                  nombre: '',
                  habilitada: true,
                  horasMinimasCarrera: null,
                },
              ],
            }
          : g
      )
    );
  }

  actualizarItemPractica24(
    grupoKey: string,
    itemKey: string,
    patch: Partial<AreaDraft>
  ): void {
    this.draftGruposPractica24.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? {
              ...g,
              items: g.items.map((it) => (it.localKey === itemKey ? { ...it, ...patch } : it)),
            }
          : g
      )
    );
  }

  eliminarItemPractica24(grupoKey: string, itemKey: string): void {
    this.draftGruposPractica24.update((list) =>
      list.map((g) =>
        g.localKey === grupoKey
          ? { ...g, items: g.items.filter((it) => it.localKey !== itemKey) }
          : g
      )
    );
  }

  subtotalGrupoPractica24(g: GrupoPractica24Draft): number {
    if (!g.habilitado) return 0;
    return g.items
      .filter((it) => it.habilitada)
      .reduce((acc, it) => acc + this.valorNumericoPositivo(it.horasMinimasCarrera), 0);
  }

  aplicarPegadoMasivo24(grupoKey: string): void {
    this.draftGruposPractica24.update((list) =>
      list.map((g) => {
        if (g.localKey !== grupoKey) return g;
        const lines = this.separarLineas(g.pegadoMasivo);
        if (lines.length === 0) return g;
        const existentes = g.items.filter((it) => it.nombre.trim().length > 0);
        const nuevos: AreaDraft[] = lines.map((nombre) => ({
          localKey: this.nextKey('it24'),
          codigo: '',
          nombre,
          habilitada: true,
          horasMinimasCarrera: null,
        }));
        return {
          ...g,
          items: [...existentes, ...nuevos],
          pegadoMasivo: '',
          mostrarPegado: false,
        };
      })
    );
  }

  agregarArea312(): void {
    this.mostrarManual312.set(true);
    this.draftAreas312.update((list) => [
      ...list,
      {
        localKey: this.nextKey('a312'),
        codigo: '',
        nombre: '',
        habilitada: true,
        horasMinimasCarrera: null,
      },
    ]);
  }

  actualizarArea312(localKey: string, patch: Partial<AreaDraft>): void {
    this.draftAreas312.update((list) =>
      list.map((a) => (a.localKey === localKey ? { ...a, ...patch } : a))
    );
  }

  eliminarArea312(localKey: string): void {
    this.draftAreas312.update((list) => list.filter((a) => a.localKey !== localKey));
  }

  // ── Validación y guardado ───────────────────────────────────────────────────
  guardar(): void {
    if (this.soloLectura()) return;
    this.intentoGuardar.set(true);
    this.errorModal.set(null);

    const errores: Partial<Record<TabEstandar, string>> = {};
    const nombreRaw = this.draftNombre().trim();
    const descRaw = this.draftDescripcion().trim();
    const nombreFinal = nombreRaw || descRaw.slice(0, 180);
    const descripcionFinal = descRaw || nombreRaw;

    // 1. Datos generales
    if (!this.draftCarreraId()) {
      errores.datos = 'Debe seleccionar una carrera para el estándar.';
    } else if (!nombreFinal) {
      errores.datos = 'Ingrese el nombre o la descripción del estándar.';
    }

    // 2.1 CCB
    const ccbPorGrupos = this.draftCcbOrganizadosPorGrupos();
    if (ccbPorGrupos) {
      const gruposCcbHab = this.draftGruposCcb21().filter(
        (g) => g.habilitado && g.titulo.trim().length > 0
      );
      if (gruposCcbHab.length === 0) {
        errores.ccb21 =
          'El Anexo 2.1 está organizado por áreas/bloques y requiere al menos un grupo CCB habilitado con título.';
      }
    }
    if (
      ccbPorGrupos &&
      !errores.ccb21 &&
      this.draftGruposCcb21().some((g) => (g.horasMinimasCarrera ?? 0) < 0)
    ) {
      errores.carga23 = 'Las horas mínimas por bloque CCB no pueden ser negativas.';
    }

    // 2.2 Competencias y Formas de Evaluación
    const desarrolla22 = this.draftDesarrolla22();
    const agrupa22 = this.draftAgrupa22();
    const codigosFormasUsados = new Set<string>();
    const mapOldToFinalCodigo = new Map<string, string>();
    const formasNormalizadas = this.draftFormas22()
      .filter((f) => f.nombre.trim().length > 0)
      .map((f, fIdx) => {
        const codigoExplicito = f.codigo?.trim();
        const codigoFinal = this.generarCodigoUnico(
          codigoExplicito || f.nombre,
          codigosFormasUsados,
          codigoExplicito ? 60 : 50
        );
        mapOldToFinalCodigo.set(f.codigo, codigoFinal);
        const escalas = f.escalas
          .filter((e) => e.etiqueta.trim().length > 0)
          .map((e, eIdx) => ({
            orden: eIdx + 1,
            codigo: e.codigo.trim() || undefined,
            etiqueta: e.etiqueta.trim(),
            descripcionReferencia: e.descripcionReferencia.trim() || null,
            esValorPorDefecto: !!e.esValorPorDefecto,
            formaEvaluacionCodigo: codigoFinal,
          }));
        return { orden: fIdx + 1, codigo: codigoFinal, nombre: f.nombre.trim(), descripcion: f.descripcion.trim() || null, escalas };
      });

    if (desarrolla22) {
      const formaSinNombre = this.draftFormas22().some((f) => f.nombre.trim().length === 0);
      if (formaSinNombre) {
        errores.comp22 =
          'Complete el nombre de todas las formas de evaluación (o elimine las que no utilice).';
      } else if (formasNormalizadas.length === 0) {
        errores.comp22 =
          'Agregue al menos una forma de evaluación en 2.2 (o use una de las plantillas rápidas).';
      } else {
        const formaSinEscalas = formasNormalizadas.find((f) => f.escalas.length === 0);
        if (formaSinEscalas) {
          errores.comp22 = `La forma de evaluación "${formaSinEscalas.nombre}" debe tener al menos una opción/nivel de escala.`;
        }
      }

      if (!errores.comp22) {
        const formaUnicaCod = formasNormalizadas.length === 1 ? formasNormalizadas[0].codigo : '';
        const gruposHab = agrupa22
          ? this.draftGrupos22().filter((g) => g.habilitado && g.titulo.trim().length > 0)
          : this.draftGrupos22();

        if (agrupa22 && gruposHab.length === 0) {
          errores.comp22 = 'En modo agrupado debe habilitar al menos un grupo o eje con título.';
        } else if (!agrupa22) {
          const itemsValidos = gruposHab.flatMap((g) =>
            g.items.filter((it) => it.enunciado.trim().length > 0)
          );
          if (itemsValidos.length === 0) {
            errores.comp22 = 'El grupo único de la sección 2.2 requiere al menos un ítem.';
          } else if (formasNormalizadas.length > 1) {
            const faltante = itemsValidos.find(
              (it) => !it.formaEvaluacionCodigo || !mapOldToFinalCodigo.has(it.formaEvaluacionCodigo)
            );
            if (faltante) {
              errores.comp22 = `Seleccione una forma de evaluación para el ítem "${faltante.enunciado.trim().slice(0, 60)}".`;
            }
          }
        } else {
          for (const g of gruposHab) {
            const itemsValidos = g.items.filter((it) => it.enunciado.trim().length > 0);
            if (itemsValidos.length === 0) {
              errores.comp22 = `El grupo habilitado "${g.titulo.trim()}" debe tener al menos un ítem.`;
              break;
            }
            if (formasNormalizadas.length > 1 && !formaUnicaCod) {
              const faltante = itemsValidos.find(
                (it) =>
                  !it.formaEvaluacionCodigo || !mapOldToFinalCodigo.has(it.formaEvaluacionCodigo)
              );
              if (faltante) {
                errores.comp22 = `Seleccione una forma de evaluación para el ítem "${faltante.enunciado.trim().slice(0, 60)}" en "${g.titulo.trim()}".`;
                break;
              }
            }
          }
        }
      }
    }

    // 2.3 Carga horaria (Anexo II)
    const duracion = this.draftDuracionMinimaAnios();
    const min311 = this.draftHorasMinimasTotal311();
    if (!errores.carga23) {
      if (duracion !== null && duracion <= 0) {
        errores.carga23 = 'La duración mínima en años debe ser mayor a 0.';
      } else if (min311 !== null && min311 < 0) {
        errores.carga23 = 'La carga horaria mínima total (Anexo II) no puede ser negativa.';
      } else if (this.draftHabilitar311() && !ccbPorGrupos) {
        const areasActivas311 = this.draftAreas311().filter(
          (a) => a.habilitada && a.nombre.trim().length > 0
        );
        if (areasActivas311.length === 0 && this.normMin(min311) === null) {
          errores.carga23 =
            'Ingrese la carga horaria mínima total de la carrera (HS) o configure grupos CCB en la sección 2.1.';
        }
      }
    }

    // 2.4 Formación práctica (Anexo III)
    const min312 = this.draftHorasMinimasTotal312();
    const practicaPorGrupos = this.draftPracticaDistribuidaEnGrupos();
    if (min312 !== null && min312 < 0) {
      errores.practica24 = 'La carga horaria mínima de formación práctica no puede ser negativa.';
    } else if (practicaPorGrupos) {
      const itemsPracticaActivos = this.draftGruposPractica24()
        .filter((g) => g.habilitado && g.titulo.trim().length > 0)
        .flatMap((g) => g.items.filter((it) => it.habilitada && it.nombre.trim().length > 0));
      if (itemsPracticaActivos.length === 0) {
        errores.practica24 =
          'El Anexo 2.4 está distribuido en grupos y requiere al menos un grupo habilitado con un ítem activo.';
      } else if (itemsPracticaActivos.some((it) => (it.horasMinimasCarrera ?? 0) < 0)) {
        errores.practica24 = 'Las horas mínimas de formación práctica no pueden ser negativas.';
      }
    }

    this.erroresPorTab.set(errores);
    const primerErrorTab = this.tabs.find((t) => !!errores[t.key]);
    if (primerErrorTab) {
      this.errorModal.set(errores[primerErrorTab.key] || null);
      this.irATab(primerErrorTab.key);
      return;
    }

    const mapAreas = (lista: AreaDraft[], tipoSeccion: TipoSeccionCargaHoraria) =>
      lista
        .filter((a) => a.nombre.trim().length > 0)
        .map((a, idx) => ({
          tipoSeccion,
          orden: idx + 1,
          codigo: a.codigo.trim() || undefined,
          nombre: a.nombre.trim(),
          etiquetaPractica: a.nombre.trim(),
          habilitada: !!a.habilitada,
          horasMinimasCarrera: a.habilitada ? this.normMin(a.horasMinimasCarrera) : null,
        }));

    const formaUnicaCod = formasNormalizadas.length === 1 ? formasNormalizadas[0].codigo : '';
    const resolverFormaCodigo = (raw: string): string | null => {
      if (raw && mapOldToFinalCodigo.has(raw)) {
        return mapOldToFinalCodigo.get(raw) || null;
      }
      return formaUnicaCod || null;
    };

    const grupos22Payload = !desarrolla22
      ? []
      : !agrupa22
        ? [
            {
              orden: 1,
              codigo: 'GRUPO_UNICO',
              titulo: 'Grupo único',
              descripcion: null,
              habilitado: true,
              items: this.draftGrupos22()
                .flatMap((g) => g.items)
                .filter((it) => it.enunciado.trim().length > 0)
                .map((it, idx) => ({
                  orden: idx + 1,
                  enunciado: it.enunciado.trim(),
                  formaEvaluacionId: null,
                  formaEvaluacionCodigo: resolverFormaCodigo(it.formaEvaluacionCodigo),
                })),
            },
          ]
        : this.draftGrupos22()
            .filter((g) => g.titulo.trim().length > 0)
            .map((g, gIdx) => ({
              orden: gIdx + 1,
              codigo: g.codigo.trim() || undefined,
              titulo: g.titulo.trim(),
              descripcion: g.descripcion.trim() || null,
              habilitado: !!g.habilitado,
              items: g.items
                .filter((it) => it.enunciado.trim().length > 0)
                .map((it, iIdx) => ({
                  orden: iIdx + 1,
                  enunciado: it.enunciado.trim(),
                  formaEvaluacionId: null,
                  formaEvaluacionCodigo: resolverFormaCodigo(it.formaEvaluacionCodigo),
                })),
            }));

    const payload: GuardarEstandarRequest = {
      carreraId: this.draftCarreraId(),
      nombre: nombreFinal,
      resolucionMinisterial: this.draftResolucion().trim() || null,
      descripcion: descripcionFinal || null,
      anioVigencia: this.draftAnio(),
      estadoVigencia: this.draftEstado(),
      tipoSeccion22: desarrolla22 ? this.draftTipo22() : 'NINGUNA',
      tipoEvaluacion22: desarrolla22 ? this.draftEval22() : 'NINGUNA',
      instrucciones22: desarrolla22 ? this.draftInstrucciones22().trim() || null : null,
      observaciones: this.draftObservaciones().trim() || null,
      duracionMinimaAnios: this.normMin(duracion),
      ccbOrganizadosPorGrupos: ccbPorGrupos,
      desarrollaCompetencias22: desarrolla22,
      agrupaCompetencias22: desarrolla22 && agrupa22,
      practicaDistribuidaEnGrupos: practicaPorGrupos,
      habilitar311: !!this.draftHabilitar311(),
      modo311: this.draftModo311(),
      horasMinimasTotal311: this.normMin(min311),
      habilitar312: !!this.draftHabilitar312(),
      modo312: this.draftModo312(),
      horasMinimasTotal312: this.normMin(min312),
      gruposCcb21: ccbPorGrupos
        ? this.draftGruposCcb21()
            .filter((g) => g.titulo.trim().length > 0)
            .map((g, gIdx) => ({
              orden: gIdx + 1,
              codigo: g.codigo.trim() || undefined,
              titulo: g.titulo.trim(),
              descripcion: g.descripcion.trim() || null,
              horasMinimasCarrera: g.habilitado ? this.normMin(g.horasMinimasCarrera) : null,
              habilitado: !!g.habilitado,
              items: g.items
                .filter((it) => it.titulo.trim().length > 0)
                .map((it, iIdx) => ({
                  orden: iIdx + 1,
                  codigo: it.codigo.trim() || undefined,
                  titulo: it.titulo.trim(),
                  descripcion: it.descripcion.trim() || null,
                })),
            }))
        : [],
      formasEvaluacion22: desarrolla22 ? formasNormalizadas : [],
      escalas: [],
      grupos22: grupos22Payload,
      gruposPractica24: practicaPorGrupos
        ? this.draftGruposPractica24()
            .filter((g) => g.titulo.trim().length > 0)
            .map((g, gIdx) => ({
              orden: gIdx + 1,
              codigo: g.codigo.trim() || undefined,
              titulo: g.titulo.trim(),
              descripcion: g.descripcion.trim() || null,
              habilitado: !!g.habilitado,
              items: mapAreas(g.items, 'PRACTICA_312'),
            }))
        : [],
      areasCargaHoraria: [
        ...(!ccbPorGrupos ? mapAreas(this.draftAreas311(), 'CARGA_TOTAL_311') : []),
        ...(!practicaPorGrupos ? mapAreas(this.draftAreas312(), 'PRACTICA_312') : []),
      ],
    };

    this.procesando.set(true);
    this.errorMessage.set(null);
    const id = this.editandoId();
    const obs = id
      ? this.estandarService.actualizar(id, payload)
      : this.estandarService.crear(payload);
    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.procesando.set(false);
        this.cerrarModal();
        this.successMessage.set(
          id ? 'Estándar actualizado correctamente.' : 'Estándar creado correctamente.'
        );
        this.cargarEstandares();
      },
      error: (err) => {
        this.procesando.set(false);
        this.errorModal.set(err.error?.message || 'No se pudo guardar el estándar.');
      },
    });
  }

  crearNuevaVersionDesdeModal(): void {
    const id = this.editandoId();
    if (!id) return;
    this.ejecutarNuevaVersion(id, this.draftNombre() || 'este estándar');
  }

  crearNuevaVersion(e: EstandarResumen): void {
    this.ejecutarNuevaVersion(e.id, e.nombre);
  }

  private ejecutarNuevaVersion(id: string, nombre: string): void {
    const ok = window.confirm(
      `Se creará una nueva versión VIGENTE copiando la configuración de "${nombre}", y la versión actual pasará a NO VIGENTE. Los planes existentes conservarán el estándar anterior sin perder datos. ¿Continuar?`
    );
    if (!ok) return;
    this.procesando.set(true);
    this.errorModal.set(null);
    this.estandarService
      .crearNuevaVersion(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (nueva) => {
          this.procesando.set(false);
          this.successMessage.set(`Nueva versión "${nueva.nombre}" creada y marcada como VIGENTE.`);
          this.cargarEstandares();
          this.cargarDraftDesdeDetalle(nueva);
          this.modalAbierto.set(true);
        },
        error: (err) => {
          this.procesando.set(false);
          const msg = err.error?.message || 'No se pudo crear la nueva versión.';
          if (this.modalAbierto()) {
            this.errorModal.set(msg);
          } else {
            this.errorMessage.set(msg);
          }
        },
      });
  }

  alternarVigencia(e: EstandarResumen): void {
    const nuevo: EstadoVigenciaEstandar = e.estadoVigencia === 'VIGENTE' ? 'NO_VIGENTE' : 'VIGENTE';
    const msg =
      nuevo === 'VIGENTE'
        ? `¿Marcar "${e.nombre}" como VIGENTE? El estándar vigente actual de la carrera pasará a NO VIGENTE.`
        : `¿Pasar "${e.nombre}" a NO VIGENTE?`;
    if (!window.confirm(msg)) return;
    this.procesando.set(true);
    this.estandarService
      .cambiarVigencia(e.id, nuevo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.procesando.set(false);
          this.successMessage.set('Estado de vigencia actualizado.');
          this.cargarEstandares();
        },
        error: (err) => {
          this.procesando.set(false);
          this.errorMessage.set(err.error?.message || 'No se pudo cambiar el estado de vigencia.');
        },
      });
  }

  etiquetaTipo22(t: TipoSeccionEstandar22): string {
    switch (t) {
      case 'COMPETENCIAS':
        return 'Competencias';
      case 'EJES':
        return 'Ejes';
      case 'BLOQUES':
        return 'Bloques';
      case 'NINGUNA':
        return 'Sin Sec. 2.2';
    }
  }

  etiquetaEval22(ev: TipoEvaluacionEstandar22): string {
    switch (ev) {
      case 'MATRIZ_MULTIPLE':
        return 'Matriz';
      case 'ESCALA_UNICA':
        return 'Escala única';
      case 'NINGUNA':
        return 'Ninguna';
    }
  }

  parseNumeroNullable(val: number | string | null | undefined): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? Math.floor(n) : null;
  }

  private valorNumericoPositivo(val: number | null | undefined): number {
    if (val === null || val === undefined) return 0;
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  private normMin(val: number | null | undefined): number | null {
    if (val === null || val === undefined || val === ('' as unknown)) return null;
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
  }

  private evaluarSuma(
    suma: number,
    totalMinimo: number | null | undefined,
    hayFilas: boolean
  ): EstadoSumaControl {
    const total = this.normMin(totalMinimo);
    if (!hayFilas && total === null) {
      return {
        estado: 'info',
        icono: 'ℹ',
        texto: 'Defina las horas mínimas totales para activar el control de suma.',
      };
    }
    if (total === null) {
      return {
        estado: 'info',
        icono: 'ℹ',
        texto: `Suma parcial configurada: ${suma} HS (total mínimo sin definir).`,
      };
    }
    if (!hayFilas || suma === 0) {
      return {
        estado: 'info',
        icono: 'ℹ',
        texto: `Total mínimo exigido: ${total} HS (sin distribución cargada).`,
      };
    }
    if (suma === total) {
      return {
        estado: 'ok',
        icono: '✓',
        texto: 'La suma coincide exactamente con el total mínimo.',
      };
    }
    if (suma < total) {
      return {
        estado: 'falta',
        icono: '⚠',
        texto: `Faltan ${total - suma} HS para alcanzar el total mínimo (${total} HS).`,
      };
    }
    return {
      estado: 'excede',
      icono: '⚠',
      texto: `La suma supera en ${suma - total} HS el total mínimo declarado (${total} HS).`,
    };
  }

  private separarLineas(raw: string): string[] {
    return (raw || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }

  private normalizarCodigo(raw: string, maxLen = 50): string {
    const norm = (raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const trimmed = norm.length > maxLen ? norm.slice(0, maxLen).replace(/_+$/, '') : norm;
    return trimmed || 'ITEM';
  }

  private generarCodigoUnico(
    baseRaw: string,
    usados: Set<string>,
    maxBaseLen = 50
  ): string {
    const base = this.normalizarCodigo(baseRaw, maxBaseLen);
    let candidate = base;
    let idx = 2;
    while (usados.has(candidate)) {
      const suffix = `_${idx}`;
      const prefix =
        base.length + suffix.length > 60
          ? base.slice(0, 60 - suffix.length).replace(/_+$/, '')
          : base;
      candidate = `${prefix || 'ITEM'}${suffix}`;
      idx += 1;
    }
    usados.add(candidate);
    return candidate;
  }
}
