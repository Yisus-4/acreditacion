import {
  CargaAreaDto,
  FichaEstandarActividad,
  GuardarFichaEstandarRequest,
  Respuesta22Dto,
  ResumenCargaDto,
} from '../estandares/estandar.models';

export type SituacionCurricular =
  | 'OBLIGATORIA'
  | 'OPTATIVA'
  | 'ELECTIVA'
  | 'PPS'
  | 'PROYECTO_INTEGRADOR'
  | 'EXTRACURRICULAR';

export interface SituacionCurricularOpcion {
  value: SituacionCurricular;
  label: string;
  obligatoria: boolean;
}

export const SITUACIONES_CURRICULARES: readonly SituacionCurricularOpcion[] = [
  { value: 'OBLIGATORIA', label: 'Obligatoria', obligatoria: true },
  { value: 'OPTATIVA', label: 'Optativa', obligatoria: false },
  { value: 'ELECTIVA', label: 'Electiva', obligatoria: false },
  { value: 'PPS', label: 'PPS (Práctica Profesional Supervisada)', obligatoria: true },
  { value: 'PROYECTO_INTEGRADOR', label: 'Proyecto Integrador', obligatoria: true },
  { value: 'EXTRACURRICULAR', label: 'Extracurricular', obligatoria: false },
];

export type EstadoDictadoCatalogo = 'ACTIVA' | 'SOLO_EXAMENES_FINALES' | 'INACTIVA';

export interface EstadoDictadoOpcion {
  value: EstadoDictadoCatalogo;
  label: string;
}

export const ESTADOS_DICTADO_CATALOGO: readonly EstadoDictadoOpcion[] = [
  { value: 'ACTIVA', label: 'Activa (dicta clases y evalúa finales)' },
  { value: 'SOLO_EXAMENES_FINALES', label: 'Solo exámenes finales' },
  { value: 'INACTIVA', label: 'Inactiva' },
];

export type OrigenLaboratorio = 'AMBITO_PRACTICA' | 'ESPACIO_FISICO';

export interface FichaEstandarActividadCatalogo extends FichaEstandarActividad {
  situacionCurricular?: string | null;
}

export interface PlanAsociadoActividadDto {
  actividadPlanId: string;
  planEstudioId: string;
  planNombre: string;
  carreraId: string;
  carreraNombre: string;
  carreraSigla: string;
  situacionCurricular: SituacionCurricular | string;
  esObligatoria: boolean;
  numeroOrden: number | null;
  grupo: string | null;
  subgrupo: string | null;
  horasReloj: number | null;
  horasPresenciales: number | null;
  horasNoPresenciales: number | null;
  horasSemanales: number | null;
  correlativas: string | null;
  docenteResponsableId: string | null;
  docenteResponsableNombre: string | null;
  estadoDictado: EstadoDictadoCatalogo | string;
  fichaEstandar: FichaEstandarActividadCatalogo | null;
}

export interface LaboratorioUsadoDto {
  ambitoId: string;
  origen: OrigenLaboratorio | string;
  denominacion: string;
  tipoCategoria: string;
  tipoAmbito: string | null;
  inmuebleNombre: string | null;
  capacidadAlumnos: number | null;
  disponibilidadHoraria: string | null;
  activo: boolean;
}

export interface ActividadCurricularCatalogoDto {
  id: string;
  codigo: string | null;
  denominacion: string;
  programaAnaliticoTexto: string | null;
  activo: boolean;
  planesAsociados: PlanAsociadoActividadDto[];
  laboratoriosQueUsa: LaboratorioUsadoDto[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface PlanVinculoRequest {
  planEstudioId: string;
  situacionCurricular?: SituacionCurricular | string | null;
  numeroOrden?: number | null;
  grupo?: string | null;
  subgrupo?: string | null;
  horasReloj?: number | null;
  horasPresenciales?: number | null;
  horasNoPresenciales?: number | null;
  horasSemanales?: number | null;
  correlativas?: string | null;
  estadoDictado?: EstadoDictadoCatalogo | string | null;
}

export interface GuardarActividadCatalogoRequest {
  codigo?: string | null;
  denominacion: string;
  programaAnaliticoTexto?: string | null;
  activo?: boolean | null;
  planesAsociados?: PlanVinculoRequest[] | null;
}

export interface FiltrosActividadesCatalogo {
  carreraId?: string;
  planEstudioId?: string;
  q?: string;
}

export type {
  CargaAreaDto,
  GuardarFichaEstandarRequest,
  Respuesta22Dto,
  ResumenCargaDto,
};
