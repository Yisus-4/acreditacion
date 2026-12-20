import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ActividadCurricularCatalogoDto,
  FichaEstandarActividadCatalogo,
  FiltrosActividadesCatalogo,
  GuardarActividadCatalogoRequest,
  GuardarFichaEstandarRequest,
} from './actividad-curricular-catalogo.models';

@Injectable({ providedIn: 'root' })
export class ActividadCurricularCatalogoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/academica/actividades-curriculares';

  listar(filtros?: FiltrosActividadesCatalogo): Observable<ActividadCurricularCatalogoDto[]> {
    let params = new HttpParams();
    if (filtros?.carreraId) {
      params = params.set('carreraId', filtros.carreraId);
    }
    if (filtros?.planEstudioId) {
      params = params.set('planEstudioId', filtros.planEstudioId);
    }
    const q = filtros?.q?.trim();
    if (q) {
      params = params.set('q', q);
    }
    return this.http.get<ActividadCurricularCatalogoDto[]>(this.baseUrl, { params });
  }

  obtenerDetalle(catalogoId: string): Observable<ActividadCurricularCatalogoDto> {
    return this.http.get<ActividadCurricularCatalogoDto>(`${this.baseUrl}/${catalogoId}`);
  }

  crear(request: GuardarActividadCatalogoRequest): Observable<ActividadCurricularCatalogoDto> {
    return this.http.post<ActividadCurricularCatalogoDto>(this.baseUrl, request);
  }

  actualizar(
    catalogoId: string,
    request: GuardarActividadCatalogoRequest
  ): Observable<ActividadCurricularCatalogoDto> {
    return this.http.put<ActividadCurricularCatalogoDto>(`${this.baseUrl}/${catalogoId}`, request);
  }

  guardarFichaPorPlan(
    catalogoId: string,
    planEstudioId: string,
    request: GuardarFichaEstandarRequest
  ): Observable<FichaEstandarActividadCatalogo> {
    return this.http.put<FichaEstandarActividadCatalogo>(
      `${this.baseUrl}/${catalogoId}/planes/${planEstudioId}/ficha`,
      request
    );
  }
}
