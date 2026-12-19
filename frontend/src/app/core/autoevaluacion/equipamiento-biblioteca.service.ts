import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoRecursoGt002 =
  | 'EQUIPAMIENTO_DIDACTICO'
  | 'CENTRO_DOCUMENTACION'
  | 'RECURSO_INFORMATICO'
  | 'BASE_DATOS_BIBLIOGRAFICA';

export const TIPOS_RECURSO_GT002: ReadonlyArray<{ value: TipoRecursoGt002; label: string }> = [
  { value: 'EQUIPAMIENTO_DIDACTICO', label: 'Equipamiento didáctico' },
  { value: 'CENTRO_DOCUMENTACION', label: 'Centro de documentación / Biblioteca' },
  { value: 'RECURSO_INFORMATICO', label: 'Recurso informático / Software' },
  { value: 'BASE_DATOS_BIBLIOGRAFICA', label: 'Base de datos bibliográfica' },
];

export const ESTADOS_OPERATIVOS_GT002: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'OPERATIVO', label: 'Operativo' },
  { value: 'MANTENIMIENTO', label: 'En mantenimiento' },
  { value: 'OBSOLETO', label: 'Obsoleto / A renovar' },
  { value: 'FUERA_DE_SERVICIO', label: 'Fuera de servicio' },
];

export interface EquipamientoBibliotecaGt002 {
  id?: string;
  denominacion: string;
  tipoRecurso: TipoRecursoGt002;
  sedeId?: string | null;
  sedeNombre?: string | null;
  espacioFisicoId?: string | null;
  espacioFisicoNombre?: string | null;
  cantidad?: number | null;
  volumenesTitulos?: number | null;
  descripcion?: string | null;
  disponibilidadHoraria?: string | null;
  estadoOperativo?: string | null;
  responsableArea?: string | null;
  observaciones?: string | null;
  esMaestro?: boolean;
  procesoId?: string | null;
  activo?: boolean;
  creadoEn?: string;
  actualizadoEn?: string;
}

@Injectable({ providedIn: 'root' })
export class EquipamientoBibliotecaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/autoevaluacion/equipamiento-biblioteca';

  listar(filtros?: {
    tipo?: string | null;
    procesoId?: string | null;
    q?: string | null;
  }): Observable<EquipamientoBibliotecaGt002[]> {
    let params = new HttpParams();
    if (filtros?.tipo && filtros.tipo.trim()) {
      params = params.set('tipo', filtros.tipo.trim());
    }
    if (filtros?.procesoId && filtros.procesoId.trim()) {
      params = params.set('procesoId', filtros.procesoId.trim());
    }
    if (filtros?.q && filtros.q.trim()) {
      params = params.set('q', filtros.q.trim());
    }
    return this.http.get<EquipamientoBibliotecaGt002[]>(this.baseUrl, { params });
  }

  crear(dto: EquipamientoBibliotecaGt002): Observable<EquipamientoBibliotecaGt002> {
    return this.http.post<EquipamientoBibliotecaGt002>(this.baseUrl, dto);
  }

  actualizar(id: string, dto: EquipamientoBibliotecaGt002): Observable<EquipamientoBibliotecaGt002> {
    return this.http.put<EquipamientoBibliotecaGt002>(`${this.baseUrl}/${id}`, dto);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
