export interface UnidadAcademicaResponse {
  id: string;
  institucionId: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface UnidadAcademicaConeauResponse {
  id: string;
  institucionId: string;
  institucionNombre?: string;
  denominacion: string;
  activa: boolean;
  cantidadSedes: number;
  creadoEn: string;
  actualizadoEn: string;
}

export interface GuardarUnidadAcademicaConeauData {
  institucionId?: string;
  denominacion: string;
  activa?: boolean;
}

export interface RegistrarUnidadAcademicaData {
  institucionId: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
}

export interface ActualizarUnidadAcademicaData {
  nombre: string;
  sigla?: string;
  descripcion?: string;
}

export interface SedeLocalizacionResponse {
  id: string;
  institucionId: string;
  unidadAcademicaId?: string;
  unidadAcademicaDenominacion?: string;
  nombre: string;
  calle: string;
  numero: string;
  piso?: string;
  codigoPostal: string;
  provinciaId: number;
  departamentoId: number;
  localidadId: number;
  esPropia: boolean;
  activo: boolean;
  direccionCompleta: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface RegistrarSedeLocalizacionData {
  institucionId: string;
  unidadAcademicaId?: string;
  nombre: string;
  calle: string;
  numero: string;
  piso?: string;
  codigoPostal: string;
  provinciaId: number;
  departamentoId: number;
  localidadId: number;
  esPropia?: boolean;
}

export interface ActualizarSedeLocalizacionData {
  nombre: string;
  unidadAcademicaId?: string;
  calle: string;
  numero: string;
  piso?: string;
  codigoPostal: string;
  provinciaId: number;
  departamentoId: number;
  localidadId: number;
  esPropia?: boolean;
}

export type ModalidadCarrera = 'PRESENCIAL' | 'DISTANCIA';
export type EstadoCarrera = 'NUEVA' | 'EN_FUNCIONAMIENTO';
export type TipoCarrera =
  | 'PREGRADO'
  | 'TERCIARIO'
  | 'GRADO'
  | 'ESPECIALIZACION'
  | 'MAESTRIA'
  | 'DOCTORADO';

export interface TituloTroncalResponse {
  id: string;
  codigo: string;
  denominacion: string;
  activo: boolean;
}

export interface CrearTituloTroncalData {
  codigo?: string;
  denominacion: string;
}

export interface CarreraResponse {
  id: string;
  unidadAcademicaId: string;
  escuelaId?: string;
  unidadAcademicaConeauId?: string;
  unidadAcademicaConeauNombre?: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
  nivel: TipoCarrera | string;
  tipoCarrera?: TipoCarrera;
  areaDisciplinaria: string;
  modalidad: ModalidadCarrera;
  estado: EstadoCarrera;
  tituloOtorgado?: string;
  tituloTroncalId?: string;
  tituloTroncalNombre?: string;
  tituloIntermedio?: string;
  nroResolucionMinisterial?: string;
  duracionAnios?: number;
  duracionMeses?: number;
  anioCreacion?: number;
  anioInicio?: number;
  activo: boolean;
  sedesIds: string[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface RegistrarCarreraData {
  unidadAcademicaId: string;
  unidadAcademicaConeauId?: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
  tipoCarrera?: TipoCarrera;
  areaDisciplinaria?: string;
  modalidad: ModalidadCarrera;
  estado: EstadoCarrera;
  tituloOtorgado?: string;
  tituloTroncalId?: string;
  tituloIntermedio?: string;
  nroResolucionMinisterial?: string;
  duracionAnios?: number;
  duracionMeses?: number;
  anioCreacion?: number;
  anioInicio?: number;
  sedesIds?: string[];
}

export interface ActualizarCarreraData {
  unidadAcademicaConeauId?: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
  tipoCarrera?: TipoCarrera;
  areaDisciplinaria?: string;
  modalidad: ModalidadCarrera;
  estado: EstadoCarrera;
  tituloOtorgado?: string;
  tituloTroncalId?: string;
  tituloIntermedio?: string;
  nroResolucionMinisterial?: string;
  duracionAnios?: number;
  duracionMeses?: number;
  anioCreacion?: number;
  anioInicio?: number;
  activo?: boolean;
  sedesIds?: string[];
}

export interface CambiarEstadoData {
  activo: boolean;
}
