import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { ConvocatoriaService } from '../../../core/convocatorias/convocatoria.service';
import { ConvocatoriaMovimientoDto } from '../../../core/convocatorias/models/convocatoria.model';

const ETAPAS_LABEL: Record<string, string> = {
  CONVOCATORIA: 'Convocatoria',
  FORMALIZACION: 'Formalización',
  NORMATIVA: 'Normativa',
  PLAN_TRABAJO: 'Plan de Trabajo',
  COMISION_AUTOEVALUACION: 'Comisión CA',
  USUARIOS_ATENEA: 'Usuarios ATENEA',
  SEGUIMIENTO: 'Seguimiento',
};

@Component({
  selector: 'app-historial-movimientos-convocatoria',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="hist-card" [class.hist-card--compact]="compacto()">
      <div class="hist-header">
        <div>
          <h3 class="hist-title">
            {{ compacto() ? 'Movimientos de esta actividad' : 'Historial de Movimientos y Trazabilidad' }}
          </h3>
          @if (!compacto()) {
            <p class="hist-sub">Registro cronológico de cambios de estado, envíos, observaciones, plazos y aprobaciones.</p>
          }
        </div>
        <button type="button" class="btn-refresh" [disabled]="cargando()" (click)="cargar()">
          {{ cargando() ? 'Actualizando...' : 'Actualizar' }}
        </button>
      </div>

      @if (!compacto()) {
        <div class="hist-filters">
          <div class="etapa-chips">
            <button type="button" class="chip" [class.active]="filtroEtapa() === ''" (click)="seleccionarEtapa('')">
              Todas
            </button>
            @for (et of etapasDisponibles; track et.code) {
              <button
                type="button"
                class="chip"
                [class.active]="filtroEtapa() === et.code"
                (click)="seleccionarEtapa(et.code)"
              >
                {{ et.label }}
              </button>
            }
          </div>
          <input
            type="text"
            class="search-input"
            placeholder="Buscar por usuario, resumen o motivo..."
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            (keyup.enter)="cargar()"
          />
        </div>
      }

      @if (error()) {
        <div class="hist-error">{{ error() }}</div>
      } @else if (cargando()) {
        <p class="hist-empty">Cargando historial de movimientos...</p>
      } @else if (movimientos().length === 0) {
        <p class="hist-empty">
          {{ compacto() ? 'Aún no hay movimientos registrados para esta actividad.' : 'No hay movimientos registrados para los filtros seleccionados.' }}
        </p>
      } @else {
        <div class="table-wrap">
          <table class="tabla">
            <thead>
              <tr>
                <th>FECHA Y HORA</th>
                <th>USUARIO</th>
                @if (!compacto()) {
                  <th>ETAPA</th>
                }
                <th>MOVIMIENTO</th>
                <th>TRANSICIÓN</th>
                <th>MOTIVO / DETALLE</th>
              </tr>
            </thead>
            <tbody>
              @for (m of movimientos(); track m.id) {
                <tr>
                  <td class="nowrap">{{ m.ocurridoEn | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>
                    <div class="actor-name">{{ m.usuarioNombre }}</div>
                    @if (m.usuarioRol) {
                      <div class="actor-rol">{{ m.usuarioRol }}</div>
                    }
                  </td>
                  @if (!compacto()) {
                    <td>
                      <span class="badge badge--etapa">{{ etiquetaEtapa(m.etapa) }}</span>
                    </td>
                  }
                  <td>
                    <div class="resumen-txt">{{ m.resumen }}</div>
                  </td>
                  <td class="nowrap">
                    @if (m.estadoAnterior || m.estadoNuevo) {
                      <span class="trans-pill">
                        @if (m.estadoAnterior) {
                          <span class="old">{{ m.estadoAnterior }}</span>
                          <span>→</span>
                        }
                        <span class="new">{{ m.estadoNuevo || '—' }}</span>
                      </span>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                  <td>
                    @if (m.motivo) {
                      <div class="motivo-txt">{{ m.motivo }}</div>
                    }
                    @if (m.detalle) {
                      <div class="detalle-txt">{{ m.detalle }}</div>
                    }
                    @if (!m.motivo && !m.detalle) {
                      <span class="muted">—</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`
    .hist-card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
    .hist-card--compact { padding: 14px; margin-top: 16px; background: #faf9fa; }
    .hist-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .hist-title { margin: 0; font-size: 16px; font-weight: 700; color: #1f1a1d; }
    .hist-card--compact .hist-title { font-size: 14px; }
    .hist-sub { margin: 4px 0 0; font-size: 12.5px; color: #5a4a53; }
    .btn-refresh { background: #ffffff; color: #6a4d5a; border: 1px solid #d1d5db; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .btn-refresh:hover:not(:disabled) { border-color: #6a4d5a; background: #f5f0f2; }
    .hist-filters { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .etapa-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip { background: #f5f5f6; color: #5a4a53; border: 1px solid #e5e7eb; border-radius: 4px; padding: 5px 10px; font-size: 12px; font-weight: 500; cursor: pointer; }
    .chip:hover { border-color: #826170; color: #1f1a1d; }
    .chip.active { background: #f5f0f2; color: #6a4d5a; border-color: #826170; font-weight: 600; }
    .search-input { width: 280px; max-width: 100%; padding: 7px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 12.5px; color: #1f1a1d; background: #ffffff; }
    .search-input:focus { outline: none; border-color: #826170; }
    .table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 6px; background: #ffffff; }
    .tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .tabla th { text-align: left; padding: 9px 11px; background: #f5f5f6; border-bottom: 1px solid #e5e7eb; color: #5a4a53; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
    .tabla td { padding: 10px 11px; border-bottom: 1px solid #e5e7eb; vertical-align: top; color: #1f1a1d; }
    .tabla tbody tr:last-child td { border-bottom: none; }
    .nowrap { white-space: nowrap; }
    .actor-name { font-weight: 600; color: #1f1a1d; }
    .actor-rol { font-size: 11px; color: #5a4a53; margin-top: 2px; }
    .badge--etapa { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; background: #f5f0f2; color: #6a4d5a; border: 1px solid #d9ccd2; white-space: nowrap; }
    .resumen-txt { font-weight: 500; color: #1f1a1d; }
    .trans-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; background: #f5f5f6; border: 1px solid #e5e7eb; border-radius: 4px; padding: 2px 7px; }
    .trans-pill .old { color: #5a4a53; }
    .trans-pill .new { color: #6a4d5a; }
    .motivo-txt { font-size: 12px; color: #1f1a1d; }
    .detalle-txt { font-size: 11.5px; color: #5a4a53; margin-top: 2px; }
    .muted { color: #9ca3af; }
    .hist-empty { margin: 0; padding: 18px; text-align: center; color: #5a4a53; font-size: 13px; }
    .hist-error { padding: 10px 12px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 6px; font-size: 13px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistorialMovimientosConvocatoriaComponent {
  private readonly convocatoriaService = inject(ConvocatoriaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly convocatoriaOProcesoId = input<string | null>(null);
  readonly actividadId = input<string | null>(null);
  readonly compacto = input<boolean>(false);

  readonly movimientos = signal<ConvocatoriaMovimientoDto[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly filtroEtapa = signal('');
  readonly busqueda = signal('');

  readonly etapasDisponibles = Object.entries(ETAPAS_LABEL).map(([code, label]) => ({ code, label }));

  constructor() {
    effect(() => {
      const targetId = this.convocatoriaOProcesoId();
      const actId = this.actividadId();
      if (actId || targetId) {
        this.cargar();
      }
    });
  }

  etiquetaEtapa(etapa: string): string {
    return ETAPAS_LABEL[etapa] || etapa;
  }

  seleccionarEtapa(code: string): void {
    this.filtroEtapa.set(code);
    this.cargar();
  }

  cargar(): void {
    const actId = this.actividadId();
    const targetId = this.convocatoriaOProcesoId();
    if (!actId && !targetId) return;

    this.cargando.set(true);
    this.error.set(null);

    const obs = actId
      ? this.convocatoriaService.listarMovimientosActividad(actId)
      : this.convocatoriaService.listarMovimientosConvocatoria(
          targetId!,
          this.filtroEtapa() || undefined,
          this.busqueda() || undefined
        );

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.movimientos.set(list);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.error || 'No se pudo cargar el historial de movimientos.');
      },
    });
  }
}
