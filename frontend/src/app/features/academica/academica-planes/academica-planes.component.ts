import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import { EstandarResumen } from '../../../core/estandares/estandar.models';
import { EstandarService } from '../../../core/estandares/estandar.service';
import { EstructuraService, CarreraResponse } from '../../../core/estructura/estructura.service';
import { PlanEstudioService } from '../../../core/planes-estudio/plan-estudio.service';
import {
  ActividadCurricularPlan,
  ActualizarAsignaturaRequest,
  CrearAsignaturaRequest,
  EstadoDictadoActividad,
  esAsignaturaInactiva,
  normalizarEstadoDictado,
} from '../../../core/planes-estudio/plan-estudio.models';
import {
  CrearPlanEstudioMaestroRequest,
  DatosCentralesService,
  OrientacionPlanFt001,
  PlanEstudioMaestro,
} from '../../../core/services/datos-centrales.service';
import { ActividadEstandarModalComponent } from '../../autoevaluacion/estructura-curricular/actividad-estandar-modal.component';
import { PlanCumplimientoEstandarPanelComponent } from '../../autoevaluacion/estructura-curricular/plan-cumplimiento-estandar-panel.component';
import { SubnavAcademicaComponent } from '../subnav-academica/subnav-academica.component';

@Component({
  selector: 'app-academica-planes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    SubnavAcademicaComponent,
    ActividadEstandarModalComponent,
    PlanCumplimientoEstandarPanelComponent,
  ],
  template: `
    <div class="acad-wrap">
      <app-subnav-academica seccionActual="Planes y Actividades Curriculares"></app-subnav-academica>

      @if (errorMessage()) {
        <div class="alert error"><span>{{ errorMessage() }}</span><button type="button" (click)="errorMessage.set(null)">✕</button></div>
      }
      @if (successMessage()) {
        <div class="alert success"><span>{{ successMessage() }}</span><button type="button" (click)="successMessage.set(null)">✕</button></div>
      }

      <section class="panel">
        <div class="bar">
          <div class="filters">
            <select [ngModel]="carreraId()" (ngModelChange)="carreraId.set($event); cargarPlanes()" aria-label="Filtrar por carrera">
              <option value="">Todas las Carreras</option>
              @for (c of carreras(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
            </select>
            <select [ngModel]="vigencia()" (ngModelChange)="vigencia.set($event); cargarPlanes()" aria-label="Filtrar por vigencia">
              <option value="">Todos los Estados</option>
              <option value="VIGENTE">Vigente</option>
              <option value="NO_VIGENTE">No Vigente</option>
            </select>
          </div>
          <div class="bar-actions">
            <a routerLink="/academica/actividades" class="btn-link-actividades">
              Gestionar en Actividades Curriculares →
            </a>
            @if (canEdit()) {
              <button type="button" class="btn-pri" (click)="abrirModalPlan()">+ Nuevo Plan de Estudio</button>
            }
          </div>
        </div>

        <table class="tabla">
          <thead>
            <tr>
              <th>Carrera</th>
              <th>Plan (FT-001)</th>
              <th>Estándar</th>
              <th>Año / Impl.</th>
              <th>Duración / Hs</th>
              <th>Actividades</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (p of planes(); track p.id) {
              <tr [class.sel]="planSeleccionado()?.id === p.id">
                <td>{{ p.carreraNombre || 'Carrera' }}</td>
                <td>
                  <strong>{{ p.nombrePlan }}</strong>
                  @if (p.codigoResolucion) {
                    <div class="sub">{{ p.codigoResolucion }}</div>
                  }
                  @if (contarOrientaciones(p.orientacionesJson) > 0) {
                    <div class="sub orient-count">
                      {{ contarOrientaciones(p.orientacionesJson) }} orientación(es)
                    </div>
                  }
                </td>
                <td>
                  @if (p.estandarNombre) {
                    <span>{{ p.estandarNombre }}</span>
                    @if (p.estandarResolucion) {
                      <div class="sub">{{ p.estandarResolucion }}</div>
                    }
                  } @else {
                    <span class="sub">Sin estándar</span>
                  }
                </td>
                <td class="num">
                  {{ p.anioAprobacion || '—' }}
                  @if (p.anioInicio && p.anioInicio !== p.anioAprobacion) {
                    <span class="sub">(Impl. {{ p.anioInicio }})</span>
                  }
                </td>
                <td class="num">
                  <div>{{ formatearDuracion(p.duracionAnios, p.duracionMeses) }}</div>
                  @if (p.horasTotales != null) {
                    <div class="sub">{{ p.horasTotales }} hs</div>
                  }
                </td>
                <td class="num">{{ p.cantidadAsignaturas ?? 0 }}</td>
                <td>
                  <span class="badge" [class.vigente]="p.estadoVigencia === 'VIGENTE'" [class.no-vigente]="p.estadoVigencia !== 'VIGENTE'">
                    {{ p.estadoVigencia === 'VIGENTE' ? 'VIGENTE' : 'NO VIGENTE' }}
                  </span>
                </td>
                <td class="acciones">
                  <button type="button" class="btn-sec" (click)="seleccionarPlan(p)">Ver Actividades Curriculares</button>
                  @if (isAea()) {
                    <button type="button" class="btn-sec" (click)="abrirModalPlan(p)">Editar Plan</button>
                  }
                  @if (canEdit()) {
                    <button type="button" class="btn-xs" (click)="cambiarVigencia(p, p.estadoVigencia === 'VIGENTE' ? 'NO_VIGENTE' : 'VIGENTE')">
                      {{ p.estadoVigencia === 'VIGENTE' ? 'Marcar No Vigente' : 'Marcar Vigente' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="8" class="empty">Sin planes registrados.</td></tr> }
          </tbody>
        </table>
      </section>

      @if (planSeleccionado()) {
        <section class="panel" style="margin-top: 20px;">
          <div class="bar">
            <div>
              <h3>Actividades Curriculares — {{ planSeleccionado()?.nombrePlan }} ({{ planSeleccionado()?.carreraNombre }})</h3>
              <p class="sub">
                Total: {{ asignaturas().length }} · Activas (Clases + Finales): {{ countActiva() }} · Solo Finales: {{ countSoloFinales() }} · Inactivas: {{ countInactiva() }}
                @if (planSeleccionado()?.estandarNombre) {
                  · Estándar: <strong>{{ planSeleccionado()?.estandarNombre }}</strong>
                }
              </p>
            </div>
            <div class="bar-actions">
              <a routerLink="/academica/actividades" class="btn-link-actividades">
                Gestionar en Actividades Curriculares →
              </a>
              @if (canEdit()) {
                <button type="button" class="btn-pri" (click)="abrirModalAsignatura()">+ Nueva Actividad Curricular</button>
              }
            </div>
          </div>

          @if (planSeleccionado()?.estandarId) {
            <app-plan-cumplimiento-estandar-panel
              [planId]="planSeleccionado()?.id"
              [refreshKey]="cumplimientoRefreshTick()"
            />
          }

          <table class="tabla">
            <thead>
              <tr><th>Ord.</th><th>Código</th><th>Nombre</th><th>Ciclo / Año</th><th>Carga Horaria</th><th>Situación</th><th>Estándar (2.2 / 3)</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              @for (a of asignaturas(); track a.id) {
                <tr>
                  <td class="num">{{ a.numeroOrden }}</td>
                  <td>{{ a.codigo || '—' }}</td>
                  <td>
                    <strong>{{ a.nombre }}</strong>
                    @if (a.docenteResponsableNombre) {
                      <div class="sub">Resp.: {{ a.docenteResponsableNombre }}</div>
                    }
                  </td>
                  <td>{{ a.grupo || '—' }} · {{ a.subgrupo || '—' }}</td>
                  <td class="num">
                    <div><strong>{{ a.horasReloj }} hs tot.</strong></div>
                    @if (a.horasSemanales != null && a.horasSemanales > 0) {
                      <div class="sub">{{ a.horasSemanales }} hs/sem</div>
                    }
                  </td>
                  <td>
                    @if (canEdit()) {
                      <select
                        class="sel-situacion"
                        [class.vigente]="normalizarSituacion(a.estadoDictado) === 'ACTIVA'"
                        [class.solo-finales]="normalizarSituacion(a.estadoDictado) === 'SOLO_EXAMENES_FINALES'"
                        [class.no-vigente]="normalizarSituacion(a.estadoDictado) === 'INACTIVA'"
                        [value]="normalizarSituacion(a.estadoDictado)"
                        (change)="cambiarSituacion(a, $any($event.target).value)"
                      >
                        <option value="ACTIVA">Activa (Clases + Finales)</option>
                        <option value="SOLO_EXAMENES_FINALES">Solo Exámenes Finales</option>
                        <option value="INACTIVA">Inactiva</option>
                      </select>
                    } @else {
                      <span
                        class="badge"
                        [class.vigente]="normalizarSituacion(a.estadoDictado) === 'ACTIVA'"
                        [class.solo-finales]="normalizarSituacion(a.estadoDictado) === 'SOLO_EXAMENES_FINALES'"
                        [class.no-vigente]="normalizarSituacion(a.estadoDictado) === 'INACTIVA'"
                      >
                        {{ etiquetaSituacion(a.estadoDictado) }}
                      </span>
                    }
                  </td>
                  <td>
                    <div style="display:flex; gap:4px; flex-wrap:wrap;">
                      <span class="badge" [class.vigente]="!!a.seccion22Completa" [class.no-vigente]="!a.seccion22Completa">
                        2.2: {{ a.seccion22Completa ? 'OK' : 'Pend.' }}
                      </span>
                      <span class="badge" [class.vigente]="!!a.seccion3Completa" [class.no-vigente]="!a.seccion3Completa">
                        3: {{ a.seccion3Completa ? 'OK' : 'Pend.' }}
                      </span>
                    </div>
                  </td>
                  <td class="acciones">
                    @if (planSeleccionado()?.estandarId && a.id) {
                      <button type="button" class="btn-xs" (click)="abrirModalFicha(a)">Ficha Estándar</button>
                    }
                    @if (canEdit()) {
                      <button type="button" class="btn-sec" (click)="abrirModalAsignatura(a)">Editar</button>
                      <button type="button" class="btn-danger" (click)="eliminarAsignatura(a)">Eliminar</button>
                    }
                  </td>
                </tr>
              } @empty { <tr><td colspan="8" class="empty">Sin actividades curriculares cargadas en este plan.</td></tr> }
            </tbody>
          </table>
        </section>
      }

      @if (modalFichaPlanId() && modalFichaActividadId()) {
        <app-actividad-estandar-modal
          [planId]="modalFichaPlanId()!"
          [actividadId]="modalFichaActividadId()!"
          (cerrar)="cerrarModalFicha()"
          (guardado)="onFichaGuardada()"
        />
      }

      @if (modalPlan()) {
        <div class="modal-bg" (keydown.escape)="cerrarModalPlan()">
          <div class="modal-box modal-ft001" role="dialog" aria-modal="true" aria-labelledby="titulo-modal-plan">
            <div class="modal-head">
              <div>
                <h3 id="titulo-modal-plan">{{ planEditando() ? 'Editar Plan de Estudio (CONEAU FT-001)' : 'Nuevo Plan de Estudio (CONEAU FT-001)' }}</h3>
                <p class="sub">Identificación estructural, duración y orientaciones del plan maestro.</p>
              </div>
              <button type="button" class="btn-close" (click)="cerrarModalPlan()" aria-label="Cerrar modal">✕</button>
            </div>

            @if (planError()) {
              <div class="alert error"><span>{{ planError() }}</span><button type="button" (click)="planError.set(null)">✕</button></div>
            }

            <form [formGroup]="planForm" (ngSubmit)="guardarPlan()" novalidate>
              <div class="grid2">
                <label class="field">
                  <span>Carrera *</span>
                  <select
                    formControlName="carreraId"
                    required
                    [class.input-error]="planSubmitIntentado() && planForm.controls.carreraId.invalid"
                    (change)="onCarreraPlanChange($any($event.target).value)"
                  >
                    <option value="">Seleccione carrera</option>
                    @for (c of carreras(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
                  </select>
                  <span class="error-inline-msg">Seleccione una carrera.</span>
                </label>

                <label class="field">
                  <span>Estándar vigente *</span>
                  <select
                    formControlName="estandarId"
                    [class.input-error]="planSubmitIntentado() && !planEditando() && planForm.controls.estandarId.invalid"
                  >
                    @if (verificandoEstandar()) {
                      <option value="">Consultando estándares vigentes...</option>
                    } @else if (opcionesEstandarModal().length === 0) {
                      <option value="">Sin estándar vigente configurado</option>
                    } @else {
                      @for (est of opcionesEstandarModal(); track est.id) {
                        <option [value]="est.id">
                          {{ est.nombre }}{{ est.resolucionMinisterial ? ' (' + est.resolucionMinisterial + ')' : '' }}
                        </option>
                      }
                    }
                  </select>
                  @if (verificandoEstandar()) {
                    <span class="field-hint">Buscando estándar vigente de la carrera...</span>
                  } @else if (estandaresVigentes().length > 0 && planForm.controls.estandarId.value) {
                    <span class="field-hint hint-ok">Estándar vigente preseleccionado automáticamente.</span>
                  }
                </label>
              </div>

              @if (!verificandoEstandar() && avisoEstandarFaltante()) {
                <div class="alert warn-estandar">
                  <span>{{ avisoEstandarFaltante() }}</span>
                  <a routerLink="/academica/estandares" class="alert-link">
                    Ir a configurar Estándares CONEAU →
                  </a>
                </div>
              }

              <div class="grid2">
                <label class="field">
                  <span>Nombre del Plan *</span>
                  <input
                    type="text"
                    formControlName="nombrePlan"
                    required
                    minlength="3"
                    placeholder="Ej: Plan 2026"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.nombrePlan.invalid"
                  />
                  <span class="error-inline-msg">Ingrese un nombre de al menos 3 caracteres.</span>
                </label>
                <label class="field">
                  <span>Resolución / Norma de Aprobación</span>
                  <input
                    type="text"
                    formControlName="codigoResolucion"
                    placeholder="Ej: Ord. HCS 015/24"
                  />
                </label>
              </div>

              <div class="grid4">
                <label class="field">
                  <span>Año de Aprobación *</span>
                  <input
                    type="number"
                    formControlName="anioAprobacion"
                    required
                    min="1970"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.anioAprobacion.invalid"
                  />
                  <span class="error-inline-msg">Año ≥ 1970.</span>
                </label>
                <label class="field">
                  <span>Año de Inicio</span>
                  <input
                    type="number"
                    formControlName="anioInicio"
                    min="1970"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.anioInicio.invalid"
                  />
                  <span class="error-inline-msg">Año ≥ 1970.</span>
                </label>
                <label class="field">
                  <span>Duración (Años) *</span>
                  <input
                    type="number"
                    formControlName="duracionAnios"
                    required
                    min="1"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.duracionAnios.invalid"
                  />
                  <span class="error-inline-msg">Mínimo 1 año.</span>
                </label>
                <label class="field">
                  <span>Duración (Meses)</span>
                  <input
                    type="number"
                    formControlName="duracionMeses"
                    min="0"
                    max="11"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.duracionMeses.invalid"
                  />
                  <span class="error-inline-msg">Entre 0 y 11.</span>
                </label>
              </div>

              <div class="grid2">
                <label class="field">
                  <span>Horas Totales *</span>
                  <input
                    type="number"
                    formControlName="horasTotales"
                    required
                    min="100"
                    [class.input-error]="planSubmitIntentado() && planForm.controls.horasTotales.invalid"
                  />
                  <span class="error-inline-msg">Mínimo 100 hs.</span>
                </label>
                <div class="duracion-preview-box">
                  <span class="field-hint">Duración registrada (FT-001)</span>
                  <strong>{{ formatearDuracion(planForm.controls.duracionAnios.value, planForm.controls.duracionMeses.value) }}</strong>
                </div>
              </div>

              <fieldset class="orientaciones-box">
                <legend>Orientaciones (CONEAU FT-001)</legend>
                <div class="orientaciones-head">
                  <p class="sub">Agregue las orientaciones, menciones o terminalidades previstas en la resolución del plan.</p>
                  <button type="button" class="btn-xs" (click)="agregarOrientacion()">+ Agregar orientación</button>
                </div>

                @if (orientaciones().length === 0) {
                  <p class="orientaciones-empty">Sin orientaciones registradas (opcional).</p>
                } @else {
                  <div class="orientaciones-table-wrap">
                    <table class="tabla-orientaciones">
                      <thead>
                        <tr>
                          <th>Denominación de la orientación</th>
                          <th>Resolución</th>
                          <th>Observaciones</th>
                          <th style="width: 72px;"></th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (o of orientaciones(); track $index) {
                          <tr>
                            <td>
                              <input
                                type="text"
                                [value]="o.denominacion"
                                (input)="actualizarOrientacion($index, 'denominacion', $any($event.target).value)"
                                placeholder="Ej: Sistemas de Información"
                                [attr.aria-label]="'Denominación de la orientación ' + ($index + 1)"
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                [value]="o.resolucionAprobacion"
                                (input)="actualizarOrientacion($index, 'resolucionAprobacion', $any($event.target).value)"
                                placeholder="Ej: Ord. HCS 020/26"
                                [attr.aria-label]="'Resolución de la orientación ' + ($index + 1)"
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                [value]="o.observaciones"
                                (input)="actualizarOrientacion($index, 'observaciones', $any($event.target).value)"
                                placeholder="Observaciones opcionales"
                                [attr.aria-label]="'Observaciones de la orientación ' + ($index + 1)"
                              />
                            </td>
                            <td class="col-quitar">
                              <button
                                type="button"
                                class="btn-danger-xs"
                                (click)="eliminarOrientacion($index)"
                                [attr.aria-label]="'Eliminar orientación ' + ($index + 1)"
                              >
                                Quitar
                              </button>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </fieldset>

              <div class="nota-ft001">
                Los puntos 2 y 3 de la ficha CONEAU FT-001 (fundamentación de modificaciones y estructura sintética narrativa) se completan en el contexto de cada Convocatoria / Autoevaluación.
              </div>

              <div class="m-actions">
                <a routerLink="/academica/actividades" class="btn-link-actividades" (click)="cerrarModalPlan()">
                  Gestionar en Actividades Curriculares →
                </a>
                <div class="m-actions-right">
                  <button type="button" class="btn-sec" (click)="cerrarModalPlan()" [disabled]="guardandoPlan()">Cancelar</button>
                  <button
                    type="submit"
                    class="btn-pri"
                    [disabled]="guardandoPlan() || verificandoEstandar() || (!planEditando() && !!avisoEstandarFaltante())"
                  >
                    {{ guardandoPlan() ? 'Guardando...' : 'Guardar Plan' }}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      }

      @if (modalAsignatura()) {
        <div class="modal-bg" (keydown.escape)="modalAsignatura.set(false)">
          <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="titulo-modal-asig">
            <h3 id="titulo-modal-asig">{{ asigEditando() ? 'Editar Actividad Curricular' : 'Nueva Actividad Curricular' }}</h3>
            <form [formGroup]="asigForm" (ngSubmit)="guardarAsignatura()" novalidate>
              <div class="grid2">
                <label class="field"><span>Código</span><input type="text" formControlName="codigo" /></label>
                <label class="field"><span>Nombre *</span><input type="text" formControlName="nombre" required /></label>
              </div>
              <div class="grid2">
                <label class="field"><span>Área / Bloque (Grupo) *</span><input type="text" formControlName="grupo" required placeholder="C.B.I. / T.B. / T.A." /></label>
                <label class="field"><span>Año (Subgrupo) *</span><input type="text" formControlName="subgrupo" required placeholder="1º / 2º / 3º" /></label>
              </div>
              <div class="grid2">
                <label class="field"><span>Carga Horaria Total (Hs Reloj) *</span><input type="number" formControlName="horasReloj" required min="0" /></label>
                <label class="field"><span>Carga Horaria Semanal (Hs)</span><input type="number" formControlName="horasSemanales" min="0" placeholder="Ej: 6" /></label>
              </div>
              <label class="field"><span>Situación Curricular en el Plan *</span>
                <select formControlName="estadoDictado" required>
                  <option value="ACTIVA">Activa — Desarrolla clases y evalúa exámenes finales</option>
                  <option value="SOLO_EXAMENES_FINALES">Solo Exámenes Finales — No dicta clases, sí toma finales</option>
                  <option value="INACTIVA">Inactiva — No desarrolla clases ni evalúa finales</option>
                </select>
              </label>
              <div class="m-actions-right">
                <button type="button" class="btn-sec" (click)="modalAsignatura.set(false)">Cancelar</button>
                <button type="submit" class="btn-pri" [disabled]="asigForm.invalid">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      --esmeralda: #1f6e5c;
      --esmeralda-hover: #175748;
      --esmeralda-tint: #eef7f4;
      --esmeralda-border: #a8d2c6;
      --texto: #1f2933;
      --texto-muted: #52606d;
    }
    .acad-wrap { max-width: 1240px; margin: 0 auto; padding: 24px; color: var(--texto); }
    .panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 18px; }
    .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .bar-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .filters { display: flex; gap: 10px; flex-wrap: wrap; }
    .filters select { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; }
    .sub { margin: 4px 0 0; color: #6b7280; font-size: 12.5px; }
    .orient-count { color: var(--esmeralda); font-weight: 600; }
    h3 { margin: 0; font-size: 17px; color: var(--texto); }
    .num { font-variant-numeric: tabular-nums; }
    .btn-link-actividades {
      color: var(--esmeralda);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      padding: 6px 8px;
      border-radius: 6px;
      transition: background-color 0.15s ease;
    }
    .btn-link-actividades:hover {
      background: var(--esmeralda-tint);
      text-decoration: underline;
    }
    .tabla { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    .tabla thead th {
      background: var(--esmeralda-tint);
      color: #184f42;
      font-weight: 600;
      font-size: 12.5px;
      border-bottom: 1px solid var(--esmeralda-border);
      padding: 10px 10px;
      text-align: left;
    }
    .tabla td { padding: 9px 10px; border-bottom: 1px solid #f3f4f6; text-align: left; vertical-align: middle; }
    .tabla tr.sel { background: var(--esmeralda-tint); box-shadow: inset 3px 0 0 var(--esmeralda); }
    .badge { padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; display: inline-block; }
    .badge.vigente { background: #ecfdf5; color: #166534; border: 1px solid #a7f3d0; }
    .badge.solo-finales { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
    .badge.no-vigente { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .sel-situacion { padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .sel-situacion.vigente { background: #ecfdf5; color: #166534; border: 1px solid #a7f3d0; }
    .sel-situacion.solo-finales { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
    .sel-situacion.no-vigente { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .acciones { display: flex; gap: 6px; flex-wrap: wrap; }
    .btn-pri {
      background: var(--esmeralda);
      color: #ffffff;
      border: none;
      padding: 8px 14px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      transition: background-color 0.15s ease;
    }
    .btn-pri:hover:not(:disabled) { background: var(--esmeralda-hover); }
    .btn-pri:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-sec {
      background: #ffffff;
      color: var(--texto-muted);
      border: 1px solid #d1d5db;
      padding: 5px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.15s ease;
    }
    .btn-sec:hover:not(:disabled) { background: var(--esmeralda-tint); border-color: var(--esmeralda-border); color: var(--esmeralda); }
    .btn-xs {
      background: var(--esmeralda-tint);
      color: var(--esmeralda);
      border: 1px solid var(--esmeralda-border);
      padding: 5px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
      transition: all 0.15s ease;
    }
    .btn-xs:hover { background: #dceee8; border-color: var(--esmeralda); }
    .btn-danger {
      background: #fff5f5;
      color: #991b1b;
      border: 1px solid #fecaca;
      padding: 5px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: background-color 0.15s ease;
    }
    .btn-danger:hover { background: #fee2e2; }
    .btn-danger-xs {
      background: #fff5f5;
      color: #991b1b;
      border: 1px solid #fecaca;
      padding: 5px 8px;
      border-radius: 5px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .btn-danger-xs:hover { background: #fee2e2; }
    .btn-close {
      background: transparent;
      border: none;
      color: #6b7280;
      font-size: 18px;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
    }
    .btn-close:hover { background: #f3f4f6; color: #111827; }
    .empty { text-align: center; padding: 24px; color: #6b7280; }
    .alert {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 12px;
      font-size: 13px;
    }
    .alert button { background: transparent; border: none; color: inherit; cursor: pointer; font-weight: 700; }
    .alert.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .alert.success { background: #ecfdf5; color: #166534; border: 1px solid #a7f3d0; }
    .alert.warn-estandar {
      flex-direction: column;
      align-items: flex-start;
      background: #fffbeb;
      color: #92400e;
      border: 1px solid #fde68a;
    }
    .alert-link { color: var(--esmeralda); font-weight: 700; text-decoration: underline; }
    .modal-bg {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 16px;
    }
    .modal-box {
      background: #fff;
      border-radius: 10px;
      padding: 20px;
      width: 100%;
      max-width: 580px;
      max-height: 92vh;
      overflow-y: auto;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
    }
    .modal-box.modal-ft001 { max-width: 820px; }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e5e7eb;
    }
    label.field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 10px;
      color: var(--texto);
    }
    input, select {
      padding: 8px 10px;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      font-weight: 400;
      font-size: 13.5px;
      background: #fff;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    input:focus, select:focus {
      outline: none;
      border-color: var(--esmeralda);
      box-shadow: 0 0 0 3px rgba(31, 110, 92, 0.14);
    }
    .field .error-inline-msg {
      display: none;
      color: #b91c1c;
      font-size: 11.5px;
      font-weight: 500;
    }
    .field :is(input, select):is(:user-invalid, .input-error) {
      border-color: #dc2626;
      background-color: #fef2f2;
    }
    .field :is(input, select):is(:user-invalid, .input-error) + .error-inline-msg {
      display: block;
    }
    .field-hint { font-size: 11.5px; font-weight: 500; color: #6b7280; }
    .field-hint.hint-ok { color: var(--esmeralda); }
    .duracion-preview-box {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      background: var(--esmeralda-tint);
      border: 1px solid var(--esmeralda-border);
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 10px;
      font-size: 13.5px;
      color: #184f42;
    }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .grid4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .orientaciones-box {
      border: 1px solid #d1d5db;
      border-radius: 8px;
      padding: 12px 14px;
      margin: 8px 0 12px;
      background: #fafafa;
    }
    .orientaciones-box legend {
      padding: 0 6px;
      font-size: 13px;
      font-weight: 700;
      color: #184f42;
    }
    .orientaciones-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .orientaciones-head .sub { margin: 0; }
    .orientaciones-empty {
      margin: 4px 0;
      font-size: 12.5px;
      color: #6b7280;
      font-style: italic;
    }
    .orientaciones-table-wrap { overflow-x: auto; }
    .tabla-orientaciones { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .tabla-orientaciones th {
      text-align: left;
      padding: 6px 6px;
      font-weight: 600;
      color: #374151;
      border-bottom: 1px solid #e5e7eb;
    }
    .tabla-orientaciones td { padding: 6px 6px; vertical-align: middle; }
    .tabla-orientaciones input { width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12.5px; }
    .col-quitar { text-align: right; }
    .nota-ft001 {
      font-size: 12px;
      line-height: 1.45;
      color: #4b5563;
      background: #f3f6f5;
      border-left: 3px solid var(--esmeralda);
      border-radius: 4px;
      padding: 8px 12px;
      margin-bottom: 14px;
    }
    .m-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid #e5e7eb;
      flex-wrap: wrap;
    }
    .m-actions-right { display: flex; justify-content: flex-end; gap: 10px; }
    @media (max-width: 720px) {
      .grid2, .grid4 { grid-template-columns: 1fr; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaPlanesComponent implements OnInit {
  private readonly datos = inject(DatosCentralesService);
  private readonly estructura = inject(EstructuraService);
  private readonly planService = inject(PlanEstudioService);
  private readonly estandarService = inject(EstandarService);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private estandarReqSeq = 0;

  readonly carreras = signal<CarreraResponse[]>([]);
  readonly planes = signal<PlanEstudioMaestro[]>([]);
  readonly planSeleccionado = signal<PlanEstudioMaestro | null>(null);
  readonly asignaturas = signal<ActividadCurricularPlan[]>([]);
  readonly carreraId = signal('');
  readonly vigencia = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly modalPlan = signal(false);
  readonly planEditando = signal<PlanEstudioMaestro | null>(null);
  readonly planError = signal<string | null>(null);
  readonly planSubmitIntentado = signal(false);
  readonly guardandoPlan = signal(false);
  readonly modalAsignatura = signal(false);
  readonly asigEditando = signal<ActividadCurricularPlan | null>(null);
  readonly estandaresVigentes = signal<EstandarResumen[]>([]);
  readonly estandarActualPlanEditando = signal<{ id: string; nombre: string; resolucionMinisterial?: string | null } | null>(null);
  readonly verificandoEstandar = signal(false);
  readonly avisoEstandarFaltante = signal<string | null>(null);
  readonly orientaciones = signal<OrientacionPlanFt001[]>([]);
  readonly modalFichaPlanId = signal<string | null>(null);
  readonly modalFichaActividadId = signal<string | null>(null);
  readonly cumplimientoRefreshTick = signal<number>(0);

  readonly isAea = computed(() => this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA'));
  readonly canEdit = computed(() => this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA'));

  readonly opcionesEstandarModal = computed(() => {
    const vigentes = this.estandaresVigentes().map((e) => ({
      id: e.id,
      nombre: e.nombre,
      resolucionMinisterial: e.resolucionMinisterial,
    }));
    const actual = this.estandarActualPlanEditando();
    if (actual && !vigentes.some((e) => e.id === actual.id)) {
      return [...vigentes, actual];
    }
    return vigentes;
  });

  readonly countActiva = computed(
    () => this.asignaturas().filter((a) => normalizarEstadoDictado(a.estadoDictado) === 'ACTIVA').length
  );
  readonly countSoloFinales = computed(
    () => this.asignaturas().filter((a) => normalizarEstadoDictado(a.estadoDictado) === 'SOLO_EXAMENES_FINALES').length
  );
  readonly countInactiva = computed(
    () => this.asignaturas().filter((a) => esAsignaturaInactiva(a.estadoDictado)).length
  );

  readonly planForm = this.fb.group({
    carreraId: ['', Validators.required],
    estandarId: ['', Validators.required],
    nombrePlan: ['', [Validators.required, Validators.minLength(3)]],
    codigoResolucion: [''],
    anioAprobacion: [new Date().getFullYear(), [Validators.required, Validators.min(1970)]],
    anioInicio: [new Date().getFullYear(), [Validators.min(1970)]],
    duracionAnios: [5, [Validators.required, Validators.min(1)]],
    duracionMeses: [0, [Validators.min(0), Validators.max(11)]],
    horasTotales: [3000, [Validators.required, Validators.min(100)]],
  });

  readonly asigForm = this.fb.group({
    codigo: [''],
    nombre: ['', Validators.required],
    grupo: ['C.B.I.', Validators.required],
    subgrupo: ['1º', Validators.required],
    horasReloj: [64, [Validators.required, Validators.min(0)]],
    horasSemanales: [null as number | null, [Validators.min(0)]],
    estadoDictado: ['ACTIVA' as EstadoDictadoActividad, Validators.required],
  });

  ngOnInit(): void {
    this.estructura.listarCarreras().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((cs) => this.carreras.set(cs));
    this.cargarPlanes();
  }

  normalizarSituacion(estado?: EstadoDictadoActividad | null): 'ACTIVA' | 'SOLO_EXAMENES_FINALES' | 'INACTIVA' {
    return normalizarEstadoDictado(estado);
  }

  etiquetaSituacion(estado?: EstadoDictadoActividad | null): string {
    const s = normalizarEstadoDictado(estado);
    if (s === 'SOLO_EXAMENES_FINALES') return 'SOLO EXÁMENES FINALES';
    if (s === 'INACTIVA') return 'INACTIVA';
    return 'ACTIVA (CLASES + FINALES)';
  }

  formatearDuracion(anios?: number | null, meses?: number | null): string {
    const a = anios ?? 0;
    const m = meses ?? 0;
    if (!a && !m) return '—';
    const partes: string[] = [];
    if (a > 0) partes.push(`${a} ${a === 1 ? 'año' : 'años'}`);
    if (m > 0) partes.push(`${m} ${m === 1 ? 'mes' : 'meses'}`);
    return partes.join(' ');
  }

  contarOrientaciones(raw?: string | null): number {
    return this.parsearOrientaciones(raw).length;
  }

  cargarPlanes(): void {
    this.datos.getPlanesEstudio(this.carreraId() || undefined, this.vigencia() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ps) => {
        this.planes.set(ps);
        const sel = this.planSeleccionado();
        if (sel) {
          const refreshed = ps.find((p) => p.id === sel.id);
          if (refreshed) {
            this.planSeleccionado.set(refreshed);
          }
        }
      });
  }

  cambiarVigencia(plan: PlanEstudioMaestro, estado: 'VIGENTE' | 'NO_VIGENTE'): void {
    this.datos.cambiarEstadoVigencia(plan.id, { estadoVigencia: estado })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set(`Plan "${plan.nombrePlan}" actualizado a ${estado}.`);
          this.cargarPlanes();
        },
        error: (err) => this.errorMessage.set('Error al cambiar vigencia: ' + (err.error?.message || err.message)),
      });
  }

  abrirModalPlan(plan?: PlanEstudioMaestro): void {
    this.planError.set(null);
    this.planSubmitIntentado.set(false);
    this.planEditando.set(plan || null);
    const carreraInicial = plan?.carreraId || this.carreraId() || '';
    const anioDefault = plan?.anioAprobacion || new Date().getFullYear();

    if (plan?.estandarId) {
      this.estandarActualPlanEditando.set({
        id: plan.estandarId,
        nombre: plan.estandarNombre || 'Estándar asignado',
        resolucionMinisterial: plan.estandarResolucion || null,
      });
    } else {
      this.estandarActualPlanEditando.set(null);
    }

    this.planForm.reset({
      carreraId: carreraInicial,
      estandarId: plan?.estandarId || '',
      nombrePlan: plan?.nombrePlan || '',
      codigoResolucion: plan?.codigoResolucion || '',
      anioAprobacion: anioDefault,
      anioInicio: plan?.anioInicio || anioDefault,
      duracionAnios: plan?.duracionAnios ?? 5,
      duracionMeses: plan?.duracionMeses ?? 0,
      horasTotales: plan?.horasTotales ?? 3000,
    });

    this.orientaciones.set(this.parsearOrientaciones(plan?.orientacionesJson));
    this.cargarEstandaresVigentesParaCarrera(carreraInicial, !plan?.estandarId);
    this.modalPlan.set(true);
  }

  cerrarModalPlan(): void {
    if (this.guardandoPlan()) return;
    this.modalPlan.set(false);
  }

  onCarreraPlanChange(cId: string): void {
    const editando = this.planEditando();
    const mismaCarrera = editando && editando.carreraId === cId;
    if (mismaCarrera && editando.estandarId) {
      this.estandarActualPlanEditando.set({
        id: editando.estandarId,
        nombre: editando.estandarNombre || 'Estándar asignado',
        resolucionMinisterial: editando.estandarResolucion || null,
      });
    } else {
      this.estandarActualPlanEditando.set(null);
    }
    this.cargarEstandaresVigentesParaCarrera(cId, !mismaCarrera || !editando?.estandarId);
  }

  cargarEstandaresVigentesParaCarrera(cId: string, autoseleccionar: boolean): void {
    const seq = ++this.estandarReqSeq;
    this.estandaresVigentes.set([]);
    this.avisoEstandarFaltante.set(null);

    if (autoseleccionar) {
      this.planForm.controls.estandarId.setValue('');
    }

    if (!cId) {
      this.verificandoEstandar.set(false);
      this.planForm.controls.estandarId.setValue('');
      return;
    }

    this.verificandoEstandar.set(true);
    this.estandarService
      .listar(cId, 'VIGENTE')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          if (seq !== this.estandarReqSeq) return;
          this.verificandoEstandar.set(false);
          const vigentes = lista || [];
          this.estandaresVigentes.set(vigentes);

          if (vigentes.length > 0) {
            const actual = this.planForm.controls.estandarId.value;
            const actualValido =
              actual &&
              (vigentes.some((e) => e.id === actual) ||
                this.estandarActualPlanEditando()?.id === actual);
            if (autoseleccionar || !actualValido) {
              this.planForm.controls.estandarId.setValue(vigentes[0].id);
            }
            this.avisoEstandarFaltante.set(null);
          } else {
            if (autoseleccionar) {
              this.planForm.controls.estandarId.setValue('');
            }
            this.avisoEstandarFaltante.set(
              'La carrera seleccionada aún no tiene un Estándar vigente configurado. Configúrelo en Estándares CONEAU antes de crear un nuevo plan.'
            );
          }
        },
        error: (err) => {
          if (seq !== this.estandarReqSeq) return;
          this.verificandoEstandar.set(false);
          if (autoseleccionar) {
            this.planForm.controls.estandarId.setValue('');
          }
          this.avisoEstandarFaltante.set(
            err.error?.message ||
              'No se pudo consultar el Estándar vigente de la carrera seleccionada.'
          );
        },
      });
  }

  agregarOrientacion(): void {
    this.orientaciones.update((lista) => [
      ...lista,
      { denominacion: '', resolucionAprobacion: '', observaciones: '' },
    ]);
  }

  actualizarOrientacion(
    index: number,
    campo: keyof OrientacionPlanFt001,
    valor: string
  ): void {
    this.orientaciones.update((lista) =>
      lista.map((item, i) => (i === index ? { ...item, [campo]: valor } : item))
    );
  }

  eliminarOrientacion(index: number): void {
    this.orientaciones.update((lista) => lista.filter((_, i) => i !== index));
  }

  private parsearOrientaciones(raw?: string | null): OrientacionPlanFt001[] {
    if (!raw || !raw.trim()) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item): OrientacionPlanFt001 | null => {
            if (typeof item === 'string') {
              const t = item.trim();
              return t ? { denominacion: t, resolucionAprobacion: '', observaciones: '' } : null;
            }
            if (item && typeof item === 'object') {
              const rec = item as Record<string, unknown>;
              const denominacion = String(rec['denominacion'] ?? rec['nombre'] ?? rec['titulo'] ?? '').trim();
              const resolucionAprobacion = String(rec['resolucionAprobacion'] ?? rec['resolucion'] ?? '').trim();
              const observaciones = String(rec['observaciones'] ?? '').trim();
              if (!denominacion && !resolucionAprobacion && !observaciones) return null;
              return { denominacion, resolucionAprobacion, observaciones };
            }
            return null;
          })
          .filter((x): x is OrientacionPlanFt001 => x !== null);
      }
      if (parsed && typeof parsed === 'object') {
        return [];
      }
    } catch {
      return [{ denominacion: raw.trim(), resolucionAprobacion: '', observaciones: '' }];
    }
    return [];
  }

  private serializarOrientaciones(lista: OrientacionPlanFt001[]): string {
    const limpias = lista
      .map((o) => ({
        denominacion: (o.denominacion || '').trim(),
        resolucionAprobacion: (o.resolucionAprobacion || '').trim(),
        observaciones: (o.observaciones || '').trim(),
      }))
      .filter((o) => o.denominacion || o.resolucionAprobacion || o.observaciones);
    return JSON.stringify(limpias);
  }

  abrirModalFicha(asig: ActividadCurricularPlan): void {
    const plan = this.planSeleccionado();
    if (!plan?.id || !asig.id) return;
    this.modalFichaPlanId.set(plan.id);
    this.modalFichaActividadId.set(asig.id);
  }

  cerrarModalFicha(): void {
    this.modalFichaPlanId.set(null);
    this.modalFichaActividadId.set(null);
  }

  onFichaGuardada(): void {
    const plan = this.planSeleccionado();
    this.cerrarModalFicha();
    this.successMessage.set('Ficha del estándar guardada correctamente.');
    if (plan?.id) {
      this.cargarAsignaturas(plan.id);
      this.cumplimientoRefreshTick.update((n) => n + 1);
    }
  }

  guardarPlan(): void {
    this.planError.set(null);
    this.planSubmitIntentado.set(true);
    const editando = this.planEditando();

    const controlesInvalidos =
      this.planForm.controls.carreraId.invalid ||
      this.planForm.controls.nombrePlan.invalid ||
      this.planForm.controls.anioAprobacion.invalid ||
      this.planForm.controls.anioInicio.invalid ||
      this.planForm.controls.duracionAnios.invalid ||
      this.planForm.controls.duracionMeses.invalid ||
      this.planForm.controls.horasTotales.invalid ||
      (!editando && this.planForm.controls.estandarId.invalid);

    if (controlesInvalidos) {
      this.planForm.markAllAsTouched();
      this.planError.set('Revise los campos obligatorios y que los meses estén entre 0 y 11.');
      return;
    }

    const v = this.planForm.value;
    const payload: CrearPlanEstudioMaestroRequest = {
      carreraId: v.carreraId!,
      nombrePlan: v.nombrePlan!.trim(),
      codigoResolucion: v.codigoResolucion?.trim() || undefined,
      anioAprobacion: Number(v.anioAprobacion),
      anioInicio: v.anioInicio ? Number(v.anioInicio) : Number(v.anioAprobacion),
      duracionAnios: Number(v.duracionAnios),
      duracionMeses: v.duracionMeses !== null && v.duracionMeses !== undefined && String(v.duracionMeses) !== ''
        ? Number(v.duracionMeses)
        : 0,
      horasTotales: Number(v.horasTotales),
      orientacionesJson: this.serializarOrientaciones(this.orientaciones()),
      estandarId: v.estandarId || undefined,
    };

    this.guardandoPlan.set(true);
    const obs$ = editando
      ? this.datos.actualizarPlanEstudio(editando.id, payload)
      : this.datos.crearPlanEstudio(payload);

    obs$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.guardandoPlan.set(false);
        this.modalPlan.set(false);
        this.planEditando.set(null);
        this.successMessage.set(editando ? 'Plan de estudio actualizado.' : 'Plan de estudio creado.');
        this.cargarPlanes();
      },
      error: (err) => {
        this.guardandoPlan.set(false);
        const msg = err.error?.error || err.error?.message || (err.status === 403 ? 'Solo usuarios autorizados pueden editar planes de estudio.' : err.message);
        this.planError.set('Error al guardar plan: ' + msg);
      },
    });
  }

  seleccionarPlan(p: PlanEstudioMaestro): void {
    this.planSeleccionado.set(p);
    this.cargarAsignaturas(p.id);
  }

  cargarAsignaturas(planId: string): void {
    this.planService.listarAsignaturas(planId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((as) => this.asignaturas.set(as));
  }

  abrirModalAsignatura(a?: ActividadCurricularPlan): void {
    this.asigEditando.set(a || null);
    this.asigForm.reset({
      codigo: a?.codigo || '',
      nombre: a?.nombre || '',
      grupo: a?.grupo || 'C.B.I.',
      subgrupo: a?.subgrupo || '1º',
      horasReloj: a?.horasReloj ?? 64,
      horasSemanales: a?.horasSemanales ?? null,
      estadoDictado: normalizarEstadoDictado(a?.estadoDictado),
    });
    this.modalAsignatura.set(true);
  }

  guardarAsignatura(): void {
    const plan = this.planSeleccionado();
    if (!plan || this.asigForm.invalid) return;
    const v = this.asigForm.value;
    const edit = this.asigEditando();
    const horasSem = v.horasSemanales !== null && v.horasSemanales !== undefined && String(v.horasSemanales) !== ''
      ? Number(v.horasSemanales)
      : null;

    const obs = edit?.id
      ? this.planService.actualizarAsignatura(plan.id, edit.id, {
          id: edit.id,
          codigo: v.codigo || '',
          nombre: v.nombre!,
          grupo: v.grupo!,
          subgrupo: v.subgrupo!,
          horasReloj: Number(v.horasReloj),
          horasSemanales: horasSem,
          estadoDictado: v.estadoDictado as EstadoDictadoActividad,
        } as ActualizarAsignaturaRequest)
      : this.planService.crearAsignatura(plan.id, {
          codigo: v.codigo || '',
          nombre: v.nombre!,
          grupo: v.grupo!,
          subgrupo: v.subgrupo!,
          horasReloj: Number(v.horasReloj),
          horasSemanales: horasSem,
          estadoDictado: v.estadoDictado as EstadoDictadoActividad,
        } as CrearAsignaturaRequest);

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.modalAsignatura.set(false);
        this.successMessage.set('Actividad curricular guardada.');
        this.cargarAsignaturas(plan.id);
        this.cargarPlanes();
      },
      error: (err) => this.errorMessage.set('Error al guardar actividad curricular: ' + (err.error?.error || err.error?.message || err.message)),
    });
  }

  cambiarSituacion(a: ActividadCurricularPlan, nuevo: EstadoDictadoActividad): void {
    const plan = this.planSeleccionado();
    if (!plan || !a.id) return;
    this.planService.cambiarEstadoDictado(plan.id, a.id, nuevo).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.successMessage.set(`Situación de "${a.nombre}" actualizada a ${this.etiquetaSituacion(nuevo)}.`);
        this.cargarAsignaturas(plan.id);
        this.cumplimientoRefreshTick.update((n) => n + 1);
      },
      error: (err) => this.errorMessage.set('Error al cambiar situación de la asignatura: ' + (err.error?.error || err.error?.message || err.message)),
    });
  }

  eliminarAsignatura(a: ActividadCurricularPlan): void {
    const plan = this.planSeleccionado();
    if (!plan || !a.id || !confirm(`¿Eliminar la actividad curricular "${a.nombre}"?`)) return;
    this.planService.eliminarAsignatura(plan.id, a.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.successMessage.set('Actividad curricular eliminada.');
        this.cargarAsignaturas(plan.id);
        this.cargarPlanes();
      },
      error: (err) => this.errorMessage.set('Error al eliminar actividad curricular: ' + (err.error?.error || err.error?.message || err.message)),
    });
  }
}
