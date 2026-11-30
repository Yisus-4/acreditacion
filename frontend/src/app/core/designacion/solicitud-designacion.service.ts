import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AgregarAsignacionCurricularRequest,
  AsignacionCurricularPeriodo,
  CambioSolicitudDesignacion,
  ComparacionPeriodosDesignacion,
  CrearSolicitudDesignacionRequest,
  DesignacionDocenteItem,
  GuardarDesignacionDocenteRequest,
  GuardarDistribucionHorariaRequest,
  HistorialDocenteDesignacion,
  ModalidadParticipacionDocente,
  MotivoCambioRequest,
  ReporteDesignacionConsulta,
  RevisionSgaRequest,
  SolicitudDesignacionDetalle,
  SolicitudDesignacionResumen,
  VistaConsolidadaPeriodo,
} from './solicitud-designacion.models';

@Injectable({ providedIn: 'root' })
export class SolicitudDesignacionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/academica/solicitudes-designacion';

  listarSolicitudes(periodoId?: string | null, departamentoId?: string | null): Observable<SolicitudDesignacionResumen[]> {
    let params = new HttpParams();
    if (periodoId) params = params.set('periodoId', periodoId);
    if (departamentoId) params = params.set('departamentoId', departamentoId);
    return this.http.get<SolicitudDesignacionResumen[]>(this.baseUrl, { params });
  }

  obtenerDetalle(solicitudId: string): Observable<SolicitudDesignacionDetalle> {
    return this.http.get<SolicitudDesignacionDetalle>(`${this.baseUrl}/${solicitudId}`);
  }

  obtenerConsolidado(periodoId: string, departamentoId?: string | null): Observable<VistaConsolidadaPeriodo> {
    let params = new HttpParams().set('periodoId', periodoId);
    if (departamentoId) params = params.set('departamentoId', departamentoId);
    return this.http.get<VistaConsolidadaPeriodo>(`${this.baseUrl}/consolidado`, { params });
  }

  obtenerHistorialDocente(docenteId: string): Observable<HistorialDocenteDesignacion[]> {
    return this.http.get<HistorialDocenteDesignacion[]>(`${this.baseUrl}/docentes/${docenteId}/historial`);
  }

  descargarPdf(solicitudId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${solicitudId}/export/pdf`, { responseType: 'blob' });
  }

  descargarExcel(solicitudId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${solicitudId}/export/excel`, { responseType: 'blob' });
  }

  consultarReporte(filtros: {
    periodoId?: string | null;
    departamentoId?: string | null;
    docenteId?: string | null;
    cargoId?: string | null;
    dedicacionId?: string | null;
    carreraId?: string | null;
    modalidad?: ModalidadParticipacionDocente | '' | null;
  }): Observable<ReporteDesignacionConsulta> {
    let params = new HttpParams();
    if (filtros.periodoId) params = params.set('periodoId', filtros.periodoId);
    if (filtros.departamentoId) params = params.set('departamentoId', filtros.departamentoId);
    if (filtros.docenteId) params = params.set('docenteId', filtros.docenteId);
    if (filtros.cargoId) params = params.set('cargoId', filtros.cargoId);
    if (filtros.dedicacionId) params = params.set('dedicacionId', filtros.dedicacionId);
    if (filtros.carreraId) params = params.set('carreraId', filtros.carreraId);
    if (filtros.modalidad) params = params.set('modalidad', filtros.modalidad);
    return this.http.get<ReporteDesignacionConsulta>('/api/academica/reportes-designacion/consulta', { params });
  }

  compararPeriodos(
    periodoBaseId: string,
    periodoComparadoId: string,
    departamentoId?: string | null
  ): Observable<ComparacionPeriodosDesignacion> {
    let params = new HttpParams()
      .set('periodoBaseId', periodoBaseId)
      .set('periodoComparadoId', periodoComparadoId);
    if (departamentoId) params = params.set('departamentoId', departamentoId);
    return this.http.get<ComparacionPeriodosDesignacion>('/api/academica/reportes-designacion/comparar', { params });
  }

  listarHistorial(solicitudId: string): Observable<CambioSolicitudDesignacion[]> {
    return this.http.get<CambioSolicitudDesignacion[]>(`${this.baseUrl}/${solicitudId}/historial`);
  }

  crearSolicitud(req: CrearSolicitudDesignacionRequest): Observable<SolicitudDesignacionDetalle> {
    return this.http.post<SolicitudDesignacionDetalle>(this.baseUrl, req);
  }

  presentarSolicitud(solicitudId: string): Observable<SolicitudDesignacionDetalle> {
    return this.http.post<SolicitudDesignacionDetalle>(`${this.baseUrl}/${solicitudId}/presentar`, {});
  }

  aprobarSolicitud(solicitudId: string, req?: RevisionSgaRequest): Observable<SolicitudDesignacionDetalle> {
    return this.http.post<SolicitudDesignacionDetalle>(`${this.baseUrl}/${solicitudId}/aprobar`, req ?? {});
  }

  observarSolicitud(solicitudId: string, req: RevisionSgaRequest): Observable<SolicitudDesignacionDetalle> {
    return this.http.post<SolicitudDesignacionDetalle>(`${this.baseUrl}/${solicitudId}/observar`, req);
  }

  agregarDesignacion(
    solicitudId: string,
    req: GuardarDesignacionDocenteRequest
  ): Observable<DesignacionDocenteItem> {
    return this.http.post<DesignacionDocenteItem>(`${this.baseUrl}/${solicitudId}/designaciones`, req);
  }

  actualizarDesignacion(
    solicitudId: string,
    designacionId: string,
    req: GuardarDesignacionDocenteRequest
  ): Observable<DesignacionDocenteItem> {
    return this.http.put<DesignacionDocenteItem>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}`,
      req
    );
  }

  excluirDesignacion(
    solicitudId: string,
    designacionId: string,
    req: MotivoCambioRequest
  ): Observable<DesignacionDocenteItem> {
    return this.http.post<DesignacionDocenteItem>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}/excluir`,
      req
    );
  }

  reactivarDesignacion(
    solicitudId: string,
    designacionId: string,
    req?: MotivoCambioRequest
  ): Observable<DesignacionDocenteItem> {
    return this.http.post<DesignacionDocenteItem>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}/reactivar`,
      req ?? {}
    );
  }

  eliminarDesignacion(solicitudId: string, designacionId: string, motivo?: string | null): Observable<void> {
    let params = new HttpParams();
    if (motivo) params = params.set('motivo', motivo);
    return this.http.delete<void>(`${this.baseUrl}/${solicitudId}/designaciones/${designacionId}`, { params });
  }

  actualizarDistribucion(
    solicitudId: string,
    designacionId: string,
    req: GuardarDistribucionHorariaRequest
  ): Observable<DesignacionDocenteItem> {
    return this.http.put<DesignacionDocenteItem>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}/distribucion`,
      req
    );
  }

  agregarAsignacion(
    solicitudId: string,
    designacionId: string,
    req: AgregarAsignacionCurricularRequest
  ): Observable<AsignacionCurricularPeriodo> {
    return this.http.post<AsignacionCurricularPeriodo>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}/asignaciones`,
      req
    );
  }

  eliminarAsignacion(
    solicitudId: string,
    designacionId: string,
    asignacionId: string,
    motivo?: string | null
  ): Observable<void> {
    let params = new HttpParams();
    if (motivo) params = params.set('motivo', motivo);
    return this.http.delete<void>(
      `${this.baseUrl}/${solicitudId}/designaciones/${designacionId}/asignaciones/${asignacionId}`,
      { params }
    );
  }
}
