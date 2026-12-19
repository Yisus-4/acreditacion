import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoActividadGt009 =
  | 'POSGRADO'
  | 'CURSO'
  | 'TALLER'
  | 'CONGRESO'
  | 'ESTANCIA'
  | 'OTRO';

export const TIPOS_ACTIVIDAD_GT009: ReadonlyArray<{ value: TipoActividadGt009; label: string }> = [
  { value: 'POSGRADO', label: 'Posgrado' },
  { value: 'CURSO', label: 'Curso' },
  { value: 'TALLER', label: 'Taller' },
  { value: 'CONGRESO', label: 'Congreso / Jornada' },
  { value: 'ESTANCIA', label: 'Estancia académica' },
  { value: 'OTRO', label: 'Otro' },
];

export interface ActualizacionDocenteGt009 {
  id: string;
  denominacion: string;
  tipoActividad: TipoActividadGt009;
  anio: number;
  fechaInicio?: string | null;
  fechaFin?: string | null;
  cargaHoraria?: number | null;
  institucionOrganizadora?: string | null;
  departamentoAcademicoId?: string | null;
  departamentoAcademicoNombre?: string | null;
  resolucionAprobacion?: string | null;
  cantidadDocentesParticipantes?: number | null;
  destinatarios?: string | null;
  objetivos?: string | null;
  observaciones?: string | null;
  activo: boolean;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface GuardarActualizacionDocenteGt009Request {
  denominacion: string;
  tipoActividad: TipoActividadGt009;
  anio: number;
  fechaInicio?: string | null;
  fechaFin?: string | null;
  cargaHoraria?: number | null;
  institucionOrganizadora?: string | null;
  departamentoAcademicoId?: string | null;
  resolucionAprobacion?: string | null;
  cantidadDocentesParticipantes?: number | null;
  destinatarios?: string | null;
  objetivos?: string | null;
  observaciones?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ActualizacionDocenteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/institucion/actualizacion-docente';

  listar(filtros?: {
    anio?: number | string | null;
    tipo?: string | null;
    q?: string | null;
  }): Observable<ActualizacionDocenteGt009[]> {
    let params = new HttpParams();
    if (filtros?.anio !== undefined && filtros?.anio !== null && String(filtros.anio).trim() !== '') {
      params = params.set('anio', String(filtros.anio).trim());
    }
    if (filtros?.tipo && filtros.tipo.trim()) {
      params = params.set('tipo', filtros.tipo.trim());
    }
    if (filtros?.q && filtros.q.trim()) {
      params = params.set('q', filtros.q.trim());
    }
    return this.http.get<ActualizacionDocenteGt009[]>(this.baseUrl, { params });
  }

  crear(req: GuardarActualizacionDocenteGt009Request): Observable<ActualizacionDocenteGt009> {
    return this.http.post<ActualizacionDocenteGt009>(this.baseUrl, req);
  }

  actualizar(
    id: string,
    req: GuardarActualizacionDocenteGt009Request
  ): Observable<ActualizacionDocenteGt009> {
    return this.http.put<ActualizacionDocenteGt009>(`${this.baseUrl}/${id}`, req);
  }

  cambiarEstado(id: string, activo: boolean): Observable<ActualizacionDocenteGt009> {
    return this.http.patch<ActualizacionDocenteGt009>(`${this.baseUrl}/${id}/estado`, { activo });
  }
}
