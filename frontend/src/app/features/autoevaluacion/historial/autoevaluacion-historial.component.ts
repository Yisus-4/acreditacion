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
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AutoevaluacionContextService } from '../../../core/autoevaluacion/autoevaluacion-context.service';
import { AutoevaluacionService } from '../../../core/autoevaluacion/autoevaluacion.service';
import { AutoevaluacionMovimientoDto } from '../../../core/autoevaluacion/autoevaluacion.models';
import { SubnavAutoevaluacionComponent } from '../subnav-autoevaluacion/subnav-autoevaluacion.component';

@Component({
  selector: 'app-autoevaluacion-historial',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, SubnavAutoevaluacionComponent],
  template: `
    <div class="hist-page">
      <app-subnav-autoevaluacion seccionActual="historial" />

      <div class="hist-card">
        <div class="hist-head">
          <div>
            <h1 class="hist-title">Historial de Movimientos de Autoevaluación</h1>
            <p class="hist-subtitle">
              Trazabilidad cronológica de cambios, cargas, sincronizaciones y cierres de actividades por dimensión.
            </p>
          </div>
          <div class="hist-scope">
            <button
              type="button"
              class="scope-btn"
              [class.active]="alcance() === 'PROCESO'"
              (click)="cambiarAlcance('PROCESO')"
            >
              Carrera activa
            </button>
            <button
              type="button"
              class="scope-btn"
              [class.active]="alcance() === 'CONVOCATORIA'"
              (click)="cambiarAlcance('CONVOCATORIA')"
            >
              Toda la convocatoria
            </button>
            <button
              type="button"
              class="btn-refresh"
              [disabled]="cargando()"
              (click)="cargarHistorial()"
            >
              {{ cargando() ? 'Actualizando...' : 'Actualizar' }}
            </button>
          </div>
        </div>

        <div class="kpi-strip">
          <div class="kpi-box">
            <span class="kpi-val">{{ movimientos().length }}</span>
            <span class="kpi-lbl">Movimientos registrados</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">{{ totalManuales() }}</span>
            <span class="kpi-lbl">Cambios manuales</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">{{ totalSincronizaciones() }}</span>
            <span class="kpi-lbl">Sincronizaciones</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">{{ dimensionesActivasCount() }}</span>
            <span class="kpi-lbl">Dimensiones con actividad</span>
          </div>
        </div>

        <div class="hist-filters">
          <div class="filter-field">
            <label for="f-dim">Dimensión</label>
            <select
              id="f-dim"
              [ngModel]="filtroDimension()"
              (ngModelChange)="onFiltroDimension($event)"
            >
              <option value="">Todas las dimensiones</option>
              <option value="GENERAL">General / Sincronización</option>
              <option value="INFRAESTRUCTURA">Infraestructura e Higiene y Seguridad</option>
              <option value="AMBITOS_FORMACION">Ámbitos de formación</option>
              <option value="ORGANIZACION_UA">Organización UA</option>
              <option value="ESTRUCTURA_CURRICULAR">Estructura curricular</option>
              <option value="ESTUDIANTES_GRADUADOS">Estudiantes y graduados</option>
              <option value="CUERPO_ACADEMICO">Cuerpo académico</option>
            </select>
          </div>

          <div class="filter-field">
            <label for="f-origen">Origen</label>
            <select
              id="f-origen"
              [ngModel]="filtroOrigen()"
              (ngModelChange)="onFiltroOrigen($event)"
            >
              <option value="">Todos los orígenes</option>
              <option value="MANUAL">Manual</option>
              <option value="SINCRONIZACION">Sincronización</option>
              <option value="AUTOMATICO">Automático</option>
              <option value="PROPAGACION_BIDIRECCIONAL">Propagación bidireccional</option>
            </select>
          </div>

          <div class="filter-field filter-search">
            <label for="f-q">Buscar</label>
            <input
              id="f-q"
              type="text"
              placeholder="Buscar por resumen, usuario, entidad, evento o motivo..."
              [ngModel]="busqueda()"
              (ngModelChange)="busqueda.set($event)"
              (keyup.enter)="cargarHistorial()"
            />
          </div>

          <button type="button" class="btn-filtrar" (click)="cargarHistorial()">
            Filtrar
          </button>
        </div>

        @if (errorMessage()) {
          <div class="alert-err">
            <span>{{ errorMessage() }}</span>
            <button type="button" (click)="errorMessage.set(null)">&times;</button>
          </div>
        }

        @if (!tieneContextoActivo()) {
          <div class="empty-box">
            Seleccione una convocatoria y carrera en la barra superior para consultar su historial de movimientos.
          </div>
        } @else if (cargando()) {
          <div class="empty-box">Cargando historial de movimientos...</div>
        } @else if (movimientos().length === 0) {
          <div class="empty-box">
            No se registran movimientos de autoevaluación para los filtros seleccionados.
          </div>
        } @else {
          <div class="table-wrap">
            <table class="hist-table">
              <thead>
                <tr>
                  <th style="width: 145px;">Fecha y hora</th>
                  <th style="width: 175px;">Dimensión</th>
                  @if (alcance() === 'CONVOCATORIA') {
                    <th style="width: 165px;">Carrera</th>
                  }
                  <th>Movimiento / Detalle</th>
                  <th style="width: 120px;">Origen</th>
                  <th style="width: 175px;">Usuario</th>
                </tr>
              </thead>
              <tbody>
                @for (m of movimientos(); track m.id) {
                  <tr>
                    <td class="col-fecha">
                      <div class="fecha-main">{{ m.creadoEn | date: 'dd/MM/yyyy' }}</div>
                      <div class="fecha-sub">{{ m.creadoEn | date: 'HH:mm:ss' }}</div>
                    </td>
                    <td>
                      <span class="dim-badge" [attr.data-dim]="m.dimension">
                        {{ etiquetaDimension(m.dimension) }}
                      </span>
                      @if (m.subseccion) {
                        <div class="sub-lbl">{{ etiquetaSubseccion(m.subseccion) }}</div>
                      }
                    </td>
                    @if (alcance() === 'CONVOCATORIA') {
                      <td class="col-carrera">{{ m.carreraNombre || '—' }}</td>
                    }
                    <td>
                      <div class="mov-resumen">{{ m.resumen }}</div>
                      <div class="mov-meta">
                        <span class="evt-code">{{ m.tipoEvento }}</span>
                        @if (m.entidadEtiqueta) {
                          <span class="meta-sep">&middot;</span>
                          <span class="ent-lbl">{{ m.entidadEtiqueta }}</span>
                        }
                      </div>
                      @if (m.valorAnterior || m.valorNuevo) {
                        <div class="delta-row">
                          @if (m.valorAnterior) {
                            <span class="val-prev">{{ m.valorAnterior }}</span>
                            <span class="val-arrow">&rarr;</span>
                          }
                          @if (m.valorNuevo) {
                            <span class="val-next">{{ m.valorNuevo }}</span>
                          }
                        </div>
                      }
                      @if (m.motivo) {
                        <div class="motivo-row">
                          <strong>Motivo:</strong> {{ m.motivo }}
                        </div>
                      }
                    </td>
                    <td>
                      <span class="origen-pill" [attr.data-origen]="m.origenCambio">
                        {{ etiquetaOrigen(m.origenCambio) }}
                      </span>
                    </td>
                    <td>
                      <div class="user-name">{{ m.usuarioNombre }}</div>
                      @if (m.usuarioRol) {
                        <span class="role-pill">{{ m.usuarioRol }}</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .hist-page {
      max-width: 1240px;
      margin: 0 auto;
      padding: 20px 24px 36px;
    }

    .hist-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 3px solid #e5b115;
      border-radius: 10px;
      padding: 20px 22px;
      box-shadow: 0 1px 3px rgba(31, 26, 29, 0.05);
    }

    .hist-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .hist-title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: #1f1a1d;
    }

    .hist-subtitle {
      margin: 4px 0 0;
      font-size: 13.5px;
      color: #5a4a53;
    }

    .hist-scope {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .scope-btn {
      padding: 7px 13px;
      font-size: 13px;
      font-weight: 600;
      color: #5a4a53;
      background: #f5f5f6;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        background: #eae3e7;
        color: #1f1a1d;
      }

      &.active {
        background: #6a4d5a;
        color: #ffffff;
        border-color: #6a4d5a;
      }
    }

    .btn-refresh {
      padding: 7px 13px;
      font-size: 13px;
      font-weight: 600;
      color: #6a4d5a;
      background: #f5f0f2;
      border: 1px solid #d6c4cc;
      border-radius: 6px;
      cursor: pointer;

      &:hover:not(:disabled) {
        background: #eae3e7;
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }

    .kpi-box {
      background: #f5f5f6;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .kpi-val {
      font-size: 20px;
      font-weight: 700;
      color: #6a4d5a;
    }

    .kpi-lbl {
      font-size: 12px;
      color: #5a4a53;
      font-weight: 500;
    }

    .hist-filters {
      display: flex;
      gap: 12px;
      align-items: flex-end;
      flex-wrap: wrap;
      background: #fafafa;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 16px;
    }

    .filter-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 190px;

      label {
        font-size: 11.5px;
        font-weight: 700;
        color: #5a4a53;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }

      select,
      input {
        height: 36px;
        padding: 6px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 13.5px;
        color: #1f1a1d;
        background: #ffffff;
      }
    }

    .filter-search {
      flex: 1 1 260px;
    }

    .btn-filtrar {
      height: 36px;
      padding: 0 16px;
      background: #826170;
      color: #ffffff;
      border: 1px solid #6a4d5a;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;

      &:hover {
        background: #6a4d5a;
      }
    }

    .alert-err {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      border-radius: 6px;
      margin-bottom: 14px;
      font-size: 13.5px;

      button {
        background: none;
        border: none;
        color: #991b1b;
        font-size: 18px;
        cursor: pointer;
      }
    }

    .empty-box {
      padding: 36px 20px;
      text-align: center;
      color: #5a4a53;
      background: #fafafa;
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      font-size: 14px;
    }

    .table-wrap {
      overflow-x: auto;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
    }

    .hist-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13.5px;

      th {
        text-align: left;
        padding: 10px 12px;
        background: #f5f0f2;
        color: #4a353f;
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        border-bottom: 1px solid #e5e7eb;
      }

      td {
        padding: 11px 12px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: top;
        color: #1f1a1d;
      }

      tbody tr:hover {
        background: #faf8f9;
      }
    }

    .col-fecha {
      white-space: nowrap;
    }

    .fecha-main {
      font-weight: 600;
      color: #1f1a1d;
    }

    .fecha-sub {
      font-size: 12px;
      color: #6b7280;
    }

    .dim-badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 12px;
      font-size: 11.5px;
      font-weight: 700;
      background: #f5f0f2;
      color: #6a4d5a;
      border: 1px solid #d6c4cc;
    }

    .sub-lbl {
      margin-top: 4px;
      font-size: 11.5px;
      color: #6b7280;
    }

    .col-carrera {
      font-weight: 600;
      color: #374151;
    }

    .mov-resumen {
      font-weight: 600;
      color: #1f1a1d;
      line-height: 1.4;
    }

    .mov-meta {
      margin-top: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      font-size: 12px;
      color: #5a4a53;
    }

    .evt-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      background: #f3f4f6;
      padding: 1px 6px;
      border-radius: 4px;
      color: #4b5563;
    }

    .meta-sep {
      color: #9ca3af;
    }

    .ent-lbl {
      font-weight: 500;
      color: #4a353f;
    }

    .delta-row {
      margin-top: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
    }

    .val-prev {
      background: #f3f4f6;
      color: #6b7280;
      padding: 2px 7px;
      border-radius: 4px;
      text-decoration: line-through;
    }

    .val-arrow {
      color: #826170;
      font-weight: 700;
    }

    .val-next {
      background: #f5f0f2;
      color: #6a4d5a;
      border: 1px solid #d6c4cc;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 600;
    }

    .motivo-row {
      margin-top: 5px;
      font-size: 12.5px;
      color: #4b5563;
      background: #fafafa;
      border-left: 3px solid #826170;
      padding: 4px 8px;
      border-radius: 0 4px 4px 0;
    }

    .origen-pill {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 700;
      background: #f3f4f6;
      color: #374151;
      border: 1px solid #d1d5db;

      &[data-origen="SINCRONIZACION"] {
        background: #f5f0f2;
        color: #6a4d5a;
        border-color: #d6c4cc;
      }

      &[data-origen="AUTOMATICO"],
      &[data-origen="PROPAGACION_BIDIRECCIONAL"] {
        background: #fef9e7;
        color: #7c5b00;
        border-color: #e5b115;
      }
    }

    .user-name {
      font-weight: 600;
      color: #1f1a1d;
    }

    .role-pill {
      display: inline-block;
      margin-top: 3px;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10.5px;
      font-weight: 600;
      background: #f5f0f2;
      color: #6a4d5a;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutoevaluacionHistorialComponent implements OnInit {
  private readonly contextService = inject(AutoevaluacionContextService);
  private readonly autoevalService = inject(AutoevaluacionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly alcance = signal<'PROCESO' | 'CONVOCATORIA'>('PROCESO');
  readonly filtroDimension = signal<string>('');
  readonly filtroOrigen = signal<string>('');
  readonly busqueda = signal<string>('');

  readonly movimientos = signal<AutoevaluacionMovimientoDto[]>([]);
  readonly cargando = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly tieneContextoActivo = computed(() => {
    if (this.alcance() === 'CONVOCATORIA') {
      return !!this.contextService.convocatoriaSeleccionadaId();
    }
    return !!this.contextService.procesoIdActivo();
  });

  readonly totalManuales = computed(
    () => this.movimientos().filter((m) => m.origenCambio === 'MANUAL').length
  );

  readonly totalSincronizaciones = computed(
    () => this.movimientos().filter((m) => m.origenCambio === 'SINCRONIZACION').length
  );

  readonly dimensionesActivasCount = computed(() => {
    const dims = new Set(this.movimientos().map((m) => m.dimension));
    return dims.size;
  });

  private ultimaClave = '';

  constructor() {
    effect(() => {
      const scope = this.alcance();
      const procId = this.contextService.procesoIdActivo() || '';
      const convId = this.contextService.convocatoriaSeleccionadaId() || '';
      const clave = `${scope}|${procId}|${convId}`;
      if (clave !== this.ultimaClave) {
        this.ultimaClave = clave;
        this.cargarHistorial();
      }
    });
  }

  ngOnInit(): void {
    this.contextService.inicializarContexto().subscribe(() => {
      this.cargarHistorial();
    });
  }

  cambiarAlcance(nuevo: 'PROCESO' | 'CONVOCATORIA'): void {
    if (this.alcance() === nuevo) return;
    this.alcance.set(nuevo);
  }

  onFiltroDimension(valor: string): void {
    this.filtroDimension.set(valor || '');
    this.cargarHistorial();
  }

  onFiltroOrigen(valor: string): void {
    this.filtroOrigen.set(valor || '');
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    const scope = this.alcance();
    const procId = this.contextService.procesoIdActivo();
    const convId = this.contextService.convocatoriaSeleccionadaId();

    const filtros = {
      dimension: this.filtroDimension() || undefined,
      origen: this.filtroOrigen() || undefined,
      q: this.busqueda().trim() || undefined,
    };

    if (scope === 'PROCESO') {
      if (!procId) {
        this.movimientos.set([]);
        return;
      }
      this.cargando.set(true);
      this.errorMessage.set(null);
      this.autoevalService
        .listarHistorialProceso(procId, filtros)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (items) => {
            this.movimientos.set(items || []);
            this.cargando.set(false);
          },
          error: (err) => {
            this.cargando.set(false);
            this.errorMessage.set(
              'No se pudo cargar el historial de movimientos: ' +
                (err.error?.message || err.error?.error || err.message)
            );
          },
        });
    } else {
      if (!convId) {
        this.movimientos.set([]);
        return;
      }
      this.cargando.set(true);
      this.errorMessage.set(null);
      this.autoevalService
        .listarHistorialConvocatoria(convId, filtros)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (items) => {
            this.movimientos.set(items || []);
            this.cargando.set(false);
          },
          error: (err) => {
            this.cargando.set(false);
            this.errorMessage.set(
              'No se pudo cargar el historial de la convocatoria: ' +
                (err.error?.message || err.error?.error || err.message)
            );
          },
        });
    }
  }

  etiquetaDimension(dim: string): string {
    const map: Record<string, string> = {
      GENERAL: 'General',
      INFRAESTRUCTURA: 'Infraestructura y HyS',
      AMBITOS_FORMACION: 'Ámbitos de formación',
      ORGANIZACION_UA: 'Organización UA',
      ESTRUCTURA_CURRICULAR: 'Estructura curricular',
      ESTUDIANTES_GRADUADOS: 'Estudiantes y graduados',
      CUERPO_ACADEMICO: 'Cuerpo académico',
    };
    return map[dim] || dim;
  }

  etiquetaSubseccion(sub: string): string {
    return sub.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  }

  etiquetaOrigen(origen: string): string {
    const map: Record<string, string> = {
      MANUAL: 'Manual',
      SINCRONIZACION: 'Sincronización',
      AUTOMATICO: 'Automático',
      PROPAGACION_BIDIRECCIONAL: 'Propagación',
    };
    return map[origen] || origen;
  }
}
