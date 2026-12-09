import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import {
  CargoDocente,
  DedicacionDocente,
  DepartamentoAcademico,
  PeriodoAcademico,
  TipoDesignacionDocente,
} from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import {
  DesignacionDocenteItem,
  ModalidadParticipacionDocente,
  SolicitudDesignacionDetalle,
  SolicitudDesignacionResumen,
  TipoSolicitudDesignacion,
  VistaConsolidadaPeriodo,
} from '../../../core/designacion/solicitud-designacion.models';
import { SolicitudDesignacionService } from '../../../core/designacion/solicitud-designacion.service';
import { CarreraResponse, EstructuraService } from '../../../core/estructura/estructura.service';
import { ActividadCurricularPlan } from '../../../core/planes-estudio/plan-estudio.models';
import { PlanEstudioService } from '../../../core/planes-estudio/plan-estudio.service';
import {
  CuerpoAcademicoMaestro,
  DatosCentralesService,
  PlanEstudioMaestro,
} from '../../../core/services/datos-centrales.service';
import { AcademicaReportesDesignacionComponent } from '../academica-reportes-designacion/academica-reportes-designacion.component';

type TabDetalle = 'DESIGNACIONES' | 'CONSOLIDADO' | 'REPORTES' | 'HISTORIAL';
type ModoMotivoAccion = 'EXCLUIR' | 'REACTIVAR' | 'BORRAR';

@Component({
  selector: 'app-academica-solicitudes-designacion',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AcademicaReportesDesignacionComponent],
  template: `
    <div class="desig-page">
      @if (errorMessage()) {
        <div class="alert error alert-floating">
          <span>{{ errorMessage() }}</span>
          <button type="button" (click)="errorMessage.set(null)">✕</button>
        </div>
      }
      @if (successMessage()) {
        <div class="alert success alert-floating">
          <span>{{ successMessage() }}</span>
          <button type="button" (click)="successMessage.set(null)">✕</button>
        </div>
      }

      <!-- Encabezado institucional sobre blanco -->
      <header class="module-header-strip">
        <div class="module-header-inner">
          <nav class="breadcrumb-nav" aria-label="Ruta de navegación">
            <a routerLink="/dashboard" class="breadcrumb-link">Inicio</a>
            <span class="breadcrumb-sep">/</span>
            <a routerLink="/institucion" class="breadcrumb-link">Gestión de la Institución</a>
            <span class="breadcrumb-sep">/</span>
            <span class="breadcrumb-current">Solicitudes de Designación</span>
          </nav>

          <div class="header-title-row">
            <div class="header-title-block">
              <h1 class="module-title">Designación y Asignación Docente</h1>
              <p class="module-subtitle">{{ subtituloContexto() }}</p>
            </div>

            <div class="header-actions">
              @if (solicitudSeleccionada(); as sel) {
                <button type="button" class="btn-sec" [disabled]="exportando()" (click)="exportarExcel(sel)">
                  Exportar Excel
                </button>
                <button type="button" class="btn-sec" [disabled]="exportando()" (click)="exportarPdf(sel)">
                  Emitir PDF Oficial
                </button>
              }
              @if (canManage()) {
                <button type="button" class="btn-pri" (click)="abrirModalNuevaSolicitud()">
                  + Nueva Solicitud
                </button>
              }
            </div>
          </div>

          <nav class="module-tabs" aria-label="Secciones de Designación Docente">
            <button
              type="button"
              class="mtab"
              [class.active]="tabDetalle() === 'DESIGNACIONES'"
              (click)="tabDetalle.set('DESIGNACIONES')"
            >
              Solicitudes del Período
            </button>
            <button
              type="button"
              class="mtab"
              [class.active]="tabDetalle() === 'CONSOLIDADO'"
              (click)="abrirTabConsolidadoActual()"
            >
              Vista Consolidada
            </button>
            <button
              type="button"
              class="mtab"
              [class.active]="tabDetalle() === 'REPORTES'"
              (click)="tabDetalle.set('REPORTES')"
            >
              Reportes y Comparador
            </button>
            <button
              type="button"
              class="mtab"
              [class.active]="tabDetalle() === 'HISTORIAL'"
              (click)="tabDetalle.set('HISTORIAL')"
            >
              Historial de Cambios
              @if (solicitudSeleccionada(); as sel) {
                ({{ sel.historialCambios.length }})
              }
            </button>
          </nav>
        </div>
      </header>

      <!-- Espacio de trabajo sobre lienzo institucional #e0e1e3 -->
      <div class="workspace-container">
        @if (tabDetalle() === 'REPORTES') {
          <app-academica-reportes-designacion [embedded]="true" />
        } @else {
          <!-- Tira de 2 indicadores sobrios -->
          <section class="kpi-strip" aria-label="Indicadores del período">
            <div class="kpi-card">
              <span class="kpi-label">DOCENTES DESIGNADOS</span>
              <strong class="kpi-value">{{ docentesDesignadosCount() }}</strong>
              <span class="kpi-sub">{{ cargosActivosCount() }} cargo(s) activo(s) en la solicitud</span>
            </div>

            <div class="kpi-card">
              <span class="kpi-gold-accent" aria-hidden="true"></span>
              <span class="kpi-label">ATENCIÓN HORARIA</span>
              <strong class="kpi-value">{{ cargosSinDistribuirCount() }} cargo(s)</strong>
              <span class="kpi-sub">Con horas sin distribuir</span>
            </div>
          </section>

          @if (tabDetalle() === 'DESIGNACIONES') {
            <!-- Vista Maestro-Detalle -->
            <div class="master-detail-grid">
              <!-- Columna izquierda: Solicitudes -->
              <aside class="master-card">
                <div class="master-header">
                  <h2 class="card-heading">Solicitudes</h2>
                  <select
                    aria-label="Filtrar por período académico"
                    class="compact-select"
                    [ngModel]="filtroPeriodoId()"
                    (ngModelChange)="filtroPeriodoId.set($event); cargarSolicitudes()"
                  >
                    <option value="">Todos los períodos</option>
                    @for (p of periodos(); track p.id) {
                      <option [value]="p.id">{{ p.denominacion }}</option>
                    }
                  </select>
                </div>

                @if (!esSoloDirectorDepto() && departamentos().length > 1) {
                  <select
                    aria-label="Filtrar por departamento académico"
                    class="depto-select"
                    [ngModel]="filtroDepartamentoId()"
                    (ngModelChange)="filtroDepartamentoId.set($event); cargarSolicitudes()"
                  >
                    <option value="">Todos los departamentos</option>
                    @for (d of departamentos(); track d.id) {
                      <option [value]="d.id">{{ d.denominacion }} ({{ d.codigo }})</option>
                    }
                  </select>
                }

                @if (cargandoLista()) {
                  <p class="muted">Cargando solicitudes...</p>
                } @else if (solicitudes().length === 0) {
                  <div class="empty-box">
                    <p>No hay solicitudes registradas para los filtros seleccionados.</p>
                    @if (canManage()) {
                      <button type="button" class="btn-pri" (click)="abrirModalNuevaSolicitud()">
                        Crear primera solicitud
                      </button>
                    }
                  </div>
                } @else {
                  <div class="solicitudes-list">
                    @for (sol of solicitudes(); track sol.id) {
                      <button
                        type="button"
                        class="sol-item"
                        [class.selected]="solicitudSeleccionada()?.id === sol.id"
                        (click)="seleccionarSolicitud(sol.id)"
                      >
                        <div class="sol-item__top">
                          <strong class="sol-item__title">
                            {{ sol.tipoSolicitud === 'ANUAL' ? 'ANUAL' : 'EXTRAORD.' }} {{ sol.periodoAnio }}
                          </strong>
                          <span class="badge" [class]="'badge--estado-' + sol.estado.toLowerCase()">
                            {{ etiquetaEstado(sol.estado) }}
                          </span>
                        </div>
                        <span class="sol-item__meta">{{ sol.cantidadDesignaciones }} cargo(s) activo(s)</span>
                        <span class="sol-item__sub">
                          {{ sol.departamentoDenominacion }}
                          @if (sol.cantidadConAlertaHoras > 0) {
                            · {{ sol.cantidadConAlertaHoras }} con hs pend.
                          }
                        </span>
                      </button>
                    }
                  </div>
                }
              </aside>

              <!-- Columna derecha: Detalle de Solicitud -->
              <section class="detail-card">
                @if (solicitudSeleccionada(); as detalle) {
                  <div class="detail-top">
                    <div class="detail-title-group">
                      <h2 class="detail-title">
                        Solicitud {{ detalle.tipoSolicitud }} {{ detalle.periodoAnio }}
                      </h2>
                      <span class="badge" [class]="'badge--estado-' + detalle.estado.toLowerCase()">
                        {{ etiquetaEstado(detalle.estado) }}
                      </span>
                      @if (!detalle.editable) {
                        <span class="badge badge--muted">Solo lectura</span>
                      }
                    </div>

                    <div class="detail-actions">
                      @if (puedeEditarSolicitud(detalle)) {
                        <button
                          type="button"
                          class="btn-outline-pri"
                          [disabled]="guardando()"
                          (click)="presentarASga(detalle)"
                        >
                          Presentar a SGA
                        </button>
                        <button type="button" class="btn-pri" (click)="abrirModalDesignacion(null)">
                          + Agregar Designación
                        </button>
                      }
                      @if (canReviewSga() && detalle.estado === 'PRESENTADA_SGA') {
                        <button
                          type="button"
                          class="btn-outline-ok"
                          [disabled]="guardando()"
                          (click)="abrirModalRevisionSga('APROBAR')"
                        >
                          Aprobar (SGA)
                        </button>
                        <button
                          type="button"
                          class="btn-outline-warn"
                          [disabled]="guardando()"
                          (click)="abrirModalRevisionSga('OBSERVAR')"
                        >
                          Observar / Devolver
                        </button>
                      }
                    </div>
                  </div>

                  @if (detalle.observacionesDepartamento) {
                    <p class="sub-desc">{{ detalle.observacionesDepartamento }}</p>
                  }

                  @if (detalle.observacionesSga) {
                    <div
                      class="sga-banner"
                      [class.sga-banner--obs]="detalle.estado === 'OBSERVADA'"
                      [class.sga-banner--neutral]="detalle.estado === 'PRESENTADA_SGA'"
                    >
                      <strong>Dictamen / Observaciones SGA:</strong> {{ detalle.observacionesSga }}
                    </div>
                  }

                  <!-- Barra de búsqueda y conteo -->
                  <div class="table-toolbar">
                    <input
                      type="text"
                      class="search-input"
                      placeholder="Buscar docente por apellido, nombre o DNI..."
                      [ngModel]="busquedaDocente()"
                      (ngModelChange)="busquedaDocente.set($event)"
                    />
                    <div class="toolbar-meta">
                      <span>Mostrando {{ designacionesFiltradas().length }} de {{ detalle.designaciones.length }} cargos</span>
                      @if (excluidosCount() > 0) {
                        <label class="toggle-excl">
                          <input
                            type="checkbox"
                            [ngModel]="mostrarExcluidos()"
                            (ngModelChange)="mostrarExcluidos.set($event)"
                          />
                          Incluir excluidos ({{ excluidosCount() }})
                        </label>
                      }
                    </div>
                  </div>

                  @if (cargandoDetalle()) {
                    <p class="muted">Actualizando detalle...</p>
                  } @else if (detalle.designaciones.length === 0) {
                    <div class="empty-box">
                      <p>Esta solicitud aún no tiene designaciones docentes cargadas.</p>
                      @if (puedeEditarSolicitud(detalle)) {
                        <button type="button" class="btn-pri" (click)="abrirModalDesignacion(null)">
                          + Agregar primera designación
                        </button>
                      }
                    </div>
                  } @else if (designacionesFiltradas().length === 0) {
                    <div class="empty-box">
                      <p>No se encontraron docentes que coincidan con "{{ busquedaDocente() }}".</p>
                    </div>
                  } @else {
                    <div class="table-wrap">
                      <table class="tabla">
                        <thead>
                          <tr>
                            <th>DOCENTE</th>
                            <th>CARGO Y DEDICACIÓN</th>
                            <th>TOPE PERÍODO</th>
                            <th>DISTRIBUCIÓN (6 ACT.)</th>
                            <th>ASIGNATURAS</th>
                            @if (puedeEditarSolicitud(detalle)) {
                              <th>ACCIONES</th>
                            }
                          </tr>
                        </thead>
                        <tbody>
                          @for (item of designacionesFiltradas(); track item.id) {
                            <tr [class.row-excluded]="item.estadoItem === 'EXCLUIDO'">
                              <td>
                                <div class="doc-name">{{ item.docenteApellido }}, {{ item.docenteNombre }}</div>
                                <div class="doc-meta">
                                  DNI {{ item.docenteDni }}
                                  @if (item.nroDesignacionMapuche) { · Mapuche {{ item.nroDesignacionMapuche }} }
                                  @else if (item.docenteLegajo) { · Leg. {{ item.docenteLegajo }} }
                                </div>
                              </td>

                              <td>
                                <div class="cargo-title">{{ item.cargoNombre }}</div>
                                <div class="doc-meta">
                                  {{ item.dedicacionNombre }} ({{ item.horasDedicacion }} hs) · {{ item.tipoDesignacionNombre }}
                                </div>
                              </td>

                              <td class="nowrap">
                                @if (item.estadoItem === 'EXCLUIDO') {
                                  <span class="doc-meta">—</span>
                                } @else {
                                  <strong [class.text-warn]="item.totalHorasDocentePeriodo === 50">
                                    {{ item.totalHorasDocentePeriodo }} / 50 hs
                                  </strong>
                                }
                              </td>

                              <td>
                                @if (item.estadoItem === 'EXCLUIDO') {
                                  <div class="dist-status dist-status--muted">Excluida</div>
                                  <div class="doc-meta">Sin cómputo horario</div>
                                } @else if (item.tieneAlertaHorasSinDistribuir) {
                                  <div class="dist-status dist-status--warn">
                                    {{ item.totalHorasDistribuidas }} / {{ item.horasDedicacion }} hs
                                  </div>
                                  <div class="dist-sub dist-sub--warn">{{ item.horasSinDistribuir }} hs sin distribuir</div>
                                } @else {
                                  <div class="dist-status dist-status--ok">
                                    {{ item.totalHorasDistribuidas }} / {{ item.horasDedicacion }} hs
                                  </div>
                                  <div class="dist-sub dist-sub--ok">Completa</div>
                                }
                              </td>

                              <td>
                                @if (item.asignaciones.length === 0) {
                                  <span class="doc-meta">Sin asignaturas asignadas</span>
                                } @else {
                                  <div class="asig-list">
                                    @for (a of item.asignaciones; track a.id) {
                                      <div class="asig-line">
                                        {{ a.actividadNombre }}
                                        <span class="doc-meta">
                                          ({{ a.modalidadParticipacion === 'DESARROLLO_CLASES' ? 'Clases' : 'Solo Finales' }})
                                        </span>
                                      </div>
                                    }
                                  </div>
                                }
                              </td>

                              @if (puedeEditarSolicitud(detalle)) {
                                <td class="actions-cell">
                                  @if (item.estadoItem === 'EXCLUIDO') {
                                    <button
                                      type="button"
                                      class="btn-link-act"
                                      [disabled]="guardando()"
                                      (click)="abrirModalMotivoAccion(item, 'REACTIVAR')"
                                    >
                                      Reactivar
                                    </button>
                                  } @else {
                                    <button type="button" class="btn-link-act" (click)="abrirModalDistribucion(item)">
                                      Distribuir
                                    </button>
                                    <span class="act-dot">·</span>
                                    <button type="button" class="btn-link-act" (click)="abrirModalAsignaciones(item)">
                                      Asign.
                                    </button>
                                    <span class="act-dot">·</span>
                                    <button type="button" class="btn-link-act" (click)="abrirModalDesignacion(item)">
                                      Editar
                                    </button>
                                    <span class="act-dot">·</span>
                                    <button
                                      type="button"
                                      class="btn-link-act btn-link-act--danger"
                                      [disabled]="guardando()"
                                      (click)="abrirModalMotivoAccion(item, 'EXCLUIR')"
                                    >
                                      Excluir
                                    </button>
                                    @if (!item.designacionOrigenId && item.estadoItem !== 'REPLICADO') {
                                      <span class="act-dot">·</span>
                                      <button
                                        type="button"
                                        class="btn-link-act btn-link-act--danger"
                                        [disabled]="guardando()"
                                        (click)="solicitarEliminarDesignacion(item)"
                                      >
                                        Borrar
                                      </button>
                                    }
                                  }
                                </td>
                              }
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                } @else {
                  <div class="empty-box">
                    <p>Seleccione una solicitud del listado para ver y gestionar sus designaciones docentes.</p>
                  </div>
                }
              </section>
            </div>
          } @else if (tabDetalle() === 'CONSOLIDADO') {
            <section class="panel-card">
              @if (consolidadoPeriodo(); as cons) {
                <p class="sub-desc" style="margin-bottom: 14px;">
                  Planta vigente consolidada de <strong>{{ cons.departamentoDenominacion }}</strong> en <strong>{{ cons.periodoDenominacion }}</strong>
                  combinando {{ cons.totalSolicitudesIncluidas }} solicitud(es) (ANUAL + EXTRAORDINARIAS sin duplicar cargos reemplazados).
                </p>
                <div class="table-wrap">
                  <table class="tabla">
                    <thead>
                      <tr>
                        <th>DOCENTE</th>
                        <th>CARGO VIGENTE</th>
                        <th>DEDICACIÓN</th>
                        <th>DISTRIBUCIÓN</th>
                        <th>TOPE PERÍODO</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (v of cons.designacionesVigentes; track v.id) {
                        <tr>
                          <td><strong>{{ v.docenteApellido }}, {{ v.docenteNombre }}</strong> <span class="doc-meta">(DNI {{ v.docenteDni }})</span></td>
                          <td>{{ v.cargoNombre }} · {{ v.tipoDesignacionNombre }}</td>
                          <td>{{ v.dedicacionNombre }} ({{ v.horasDedicacion }} hs)</td>
                          <td>{{ v.totalHorasDistribuidas }} / {{ v.horasDedicacion }} hs</td>
                          <td><strong>{{ v.totalHorasDocentePeriodo }} / 50 hs</strong></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <div class="empty-box">
                  <p>Seleccione una solicitud para consultar la vista consolidada de su período y departamento.</p>
                </div>
              }
            </section>
          } @else {
            <!-- Pestaña HISTORIAL DE CAMBIOS -->
            <section class="panel-card">
              @if (solicitudSeleccionada(); as detalle) {
                @if (detalle.historialCambios.length === 0) {
                  <div class="empty-box">
                    <p>Aún no hay movimientos registrados en el historial de esta solicitud.</p>
                  </div>
                } @else {
                  <div class="table-wrap">
                    <table class="tabla">
                      <thead>
                        <tr>
                          <th>FECHA Y HORA</th>
                          <th>USUARIO</th>
                          <th>EVENTO</th>
                          <th>VALOR ANTERIOR → NUEVO</th>
                          <th>MOTIVO / OBSERVACIÓN</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (h of detalle.historialCambios; track h.id) {
                          <tr>
                            <td class="nowrap">{{ h.fechaCambio | date: 'dd/MM/yyyy HH:mm' }}</td>
                            <td>{{ h.usuarioNombre || 'Sistema' }}</td>
                            <td><span class="badge badge--muted">{{ etiquetaEvento(h.tipoEvento) }}</span></td>
                            <td>
                              @if (h.valorAnterior) {
                                <div class="diff-old">− {{ h.valorAnterior }}</div>
                              }
                              @if (h.valorNuevo) {
                                <div class="diff-new">+ {{ h.valorNuevo }}</div>
                              }
                            </td>
                            <td>{{ h.motivo || '—' }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              } @else {
                <div class="empty-box">
                  <p>Seleccione una solicitud para consultar su historial de cambios y auditoría.</p>
                </div>
              }
            </section>
          }
        }
      </div>

      <!-- MODAL 1: Nueva Solicitud (con Clonación) -->
      @if (modalNuevaSolicitud()) {
        <div class="modal-backdrop" (click)="modalNuevaSolicitud.set(false)">
          <div class="modal" (click)="$event.stopPropagation()">
            <h3>Nueva Solicitud de Designación</h3>
            <div class="form-grid">
              <label>
                Departamento Académico *
                <select [(ngModel)]="nuevaSolForm.departamentoAcademicoId" [disabled]="esSoloDirectorDepto()">
                  <option value="">Seleccione un departamento...</option>
                  @for (d of departamentos(); track d.id) {
                    <option [value]="d.id">{{ d.denominacion }} ({{ d.codigo }})</option>
                  }
                </select>
              </label>

              <label>
                Período Académico *
                <select [(ngModel)]="nuevaSolForm.periodoAcademicoId">
                  <option value="">Seleccione un período...</option>
                  @for (p of periodos(); track p.id) {
                    <option [value]="p.id">{{ p.denominacion }} ({{ p.codigo }})</option>
                  }
                </select>
              </label>

              <label>
                Tipo de Solicitud *
                <select [(ngModel)]="nuevaSolForm.tipoSolicitud">
                  <option value="ANUAL">ANUAL (General del Departamento)</option>
                  <option value="EXTRAORDINARIA">EXTRAORDINARIA (Movimiento durante el período)</option>
                </select>
              </label>

              @if (nuevaSolForm.tipoSolicitud === 'ANUAL') {
                <label class="chk-box">
                  <input type="checkbox" [(ngModel)]="nuevaSolForm.clonarPeriodoAnterior" />
                  <span>
                    <strong>Clonar automáticamente el período anterior:</strong>
                    copia los cargos activos, distribución en 6 actividades y asignaturas vigentes de la última solicitud aprobada/presentada del Departamento.
                  </span>
                </label>
              }

              <label>
                Observaciones del Departamento
                <textarea rows="3" [(ngModel)]="nuevaSolForm.observacionesDepartamento" placeholder="Opcional"></textarea>
              </label>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-sec" (click)="modalNuevaSolicitud.set(false)">Cancelar</button>
              <button type="button" class="btn-pri" [disabled]="guardando()" (click)="crearSolicitud()">
                {{ guardando() ? 'Procesando...' : 'Crear Solicitud' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 2: Agregar / Editar Cargo y Dedicación -->
      @if (modalDesignacion()) {
        <div class="modal-backdrop" (click)="modalDesignacion.set(false)">
          <div class="modal" (click)="$event.stopPropagation()">
            <h3>{{ editandoDesignacionItem() ? 'Editar Cargo y Dedicación' : 'Agregar Cargo / Designación Docente' }}</h3>
            <div class="form-grid">
              <label>
                Docente *
                <select [(ngModel)]="desigForm.docenteId" [disabled]="!!editandoDesignacionItem()">
                  <option value="">Seleccione un docente...</option>
                  @for (doc of docentesDisponibles(); track doc.id) {
                    <option [value]="doc.id">
                      {{ doc.apellido }}, {{ doc.nombre }} — DNI {{ doc.dni }}
                      @if (doc.legajo) { (Leg. {{ doc.legajo }}) }
                    </option>
                  }
                </select>
              </label>

              <label>
                Cargo Docente *
                <select [(ngModel)]="desigForm.cargoDocenteId">
                  <option value="">Seleccione cargo...</option>
                  @for (c of cargos(); track c.id) {
                    <option [value]="c.id">{{ c.nombre }}</option>
                  }
                </select>
              </label>

              <label>
                Dedicación *
                <select [(ngModel)]="desigForm.dedicacionDocenteId">
                  <option value="">Seleccione dedicación...</option>
                  @for (ded of dedicaciones(); track ded.id) {
                    <option [value]="ded.id">{{ ded.nombre }} ({{ ded.horasSemanales }} hs/sem)</option>
                  }
                </select>
              </label>

              <label>
                Tipo de Designación *
                <select [(ngModel)]="desigForm.tipoDesignacionId">
                  <option value="">Seleccione tipo...</option>
                  @for (t of tiposDesignacion(); track t.id) {
                    <option [value]="t.id">{{ t.nombre }}</option>
                  }
                </select>
              </label>

              <label>
                N° Designación SIU-Mapuche
                <input type="text" [(ngModel)]="desigForm.nroDesignacionMapuche" placeholder="Opcional" />
              </label>

              <label>
                Observaciones
                <textarea rows="2" [(ngModel)]="desigForm.observaciones" placeholder="Opcional"></textarea>
              </label>

              @if (!editandoDesignacionItem() && solicitudSeleccionada()?.tipoSolicitud === 'EXTRAORDINARIA' && cargosVigentesDocenteSeleccionado().length > 0) {
                <label>
                  ¿Reemplaza un cargo vigente de este docente en el período?
                  <select [(ngModel)]="desigForm.designacionReemplazadaId">
                    <option value="">No — es un cargo adicional nuevo</option>
                    @for (prev of cargosVigentesDocenteSeleccionado(); track prev.id) {
                      <option [value]="prev.id">
                        Reemplaza: {{ prev.cargoNombre }} ({{ prev.dedicacionNombre }} · {{ prev.horasDedicacion }} hs)
                      </option>
                    }
                  </select>
                </label>
              }

              @if (requiereMotivoModalCargo()) {
                <label class="motivo-highlight">
                  Motivo de la modificación (obligatorio) *
                  <input
                    type="text"
                    [(ngModel)]="desigForm.motivoCambio"
                    placeholder="Ej.: Promoción ordinaria / Ajuste por observación SGA"
                  />
                </label>
              }
            </div>

            @if (desigForm.docenteId && desigForm.dedicacionDocenteId) {
              <div class="preview-cap" [class.preview-cap--over]="horasProyectadasDocente() > 50">
                Carga proyectada en el período:
                <strong>{{ horasProyectadasDocente() }} / 50 hs semanales</strong>
                @if (!docenteYaEnSolicitudActual()) {
                  <span> (referencia local; el servidor valida el acumulado global del período).</span>
                }
                @if (horasProyectadasDocente() > 50) {
                  <span> — Supera el tope institucional de 50 hs.</span>
                }
              </div>
            }

            <div class="modal-actions">
              <button type="button" class="btn-sec" (click)="modalDesignacion.set(false)">Cancelar</button>
              <button
                type="button"
                class="btn-pri"
                [disabled]="guardando() || horasProyectadasDocente() > 50"
                (click)="guardarDesignacion()"
              >
                {{ guardando() ? 'Guardando...' : 'Guardar Designación' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 3: Distribución Horaria en 6 Actividades -->
      @if (modalDistribucion(); as target) {
        <div class="modal-backdrop" (click)="modalDistribucion.set(null)">
          <div class="modal" (click)="$event.stopPropagation()">
            <h3>Distribución Horaria Semanal</h3>
            <p class="sub-desc">
              {{ target.docenteApellido }}, {{ target.docenteNombre }} · {{ target.cargoNombre }} ({{ target.horasDedicacion }} hs/sem)
            </p>

            <div class="dist-grid">
              <label>
                1. Desarrollo de clases
                <input type="number" min="0" [(ngModel)]="distForm.horasClases" />
              </label>
              <label>
                2. Investigación
                <input type="number" min="0" [(ngModel)]="distForm.horasInvestigacion" />
              </label>
              <label>
                3. Extensión
                <input type="number" min="0" [(ngModel)]="distForm.horasExtension" />
              </label>
              <label>
                4. Gestión
                <input type="number" min="0" [(ngModel)]="distForm.horasGestion" />
              </label>
              <label>
                5. Dirección de tesis / TF
                <input type="number" min="0" [(ngModel)]="distForm.horasDireccionTesis" />
              </label>
              <label>
                6. Otras actividades académicas
                <input type="number" min="0" [(ngModel)]="distForm.horasOtras" />
              </label>
            </div>

            @if (requiereMotivoItem(target)) {
              <div class="form-grid">
                <label class="motivo-highlight">
                  Motivo del cambio horario (obligatorio) *
                  <input
                    type="text"
                    [(ngModel)]="distForm.motivoCambio"
                    placeholder="Indique el motivo de la redistribución horaria"
                  />
                </label>
              </div>
            }

            <div
              class="preview-cap"
              [class.preview-cap--over]="tieneNegativosDistribucion() || sumaDistribucionModal() > target.horasDedicacion"
              [class.preview-cap--warn]="!tieneNegativosDistribucion() && sumaDistribucionModal() < target.horasDedicacion"
            >
              @if (tieneNegativosDistribucion()) {
                <span>Las horas por actividad no pueden ser negativas.</span>
              } @else {
                Total distribuido: <strong>{{ sumaDistribucionModal() }} / {{ target.horasDedicacion }} hs</strong>
                @if (sumaDistribucionModal() > target.horasDedicacion) {
                  <span> — Excede la dedicación de {{ target.horasDedicacion }} hs.</span>
                } @else if (sumaDistribucionModal() < target.horasDedicacion) {
                  <span> — Quedan {{ target.horasDedicacion - sumaDistribucionModal() }} hs sin distribuir.</span>
                } @else {
                  <span> — Distribución completa.</span>
                }
              }
            </div>

            <div class="modal-actions">
              <button type="button" class="btn-sec" (click)="modalDistribucion.set(null)">Cancelar</button>
              <button
                type="button"
                class="btn-pri"
                [disabled]="guardando() || tieneNegativosDistribucion() || sumaDistribucionModal() > target.horasDedicacion"
                (click)="guardarDistribucion(target)"
              >
                {{ guardando() ? 'Guardando...' : 'Guardar Distribución' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 4: Asignación de Asignaturas -->
      @if (modalAsignaciones(); as target) {
        <div class="modal-backdrop" (click)="modalAsignaciones.set(null)">
          <div class="modal modal--wide" (click)="$event.stopPropagation()">
            <h3>Asignaturas Asignadas — {{ target.docenteApellido }}, {{ target.docenteNombre }}</h3>
            <p class="sub-desc">
              {{ target.cargoNombre }} · {{ target.dedicacionNombre }} ({{ target.horasDedicacion }} hs/sem).
              Puede asignar asignaturas de planes vigentes o no vigentes, diferenciando Desarrollo de Clases vs. Solo Exámenes Finales.
            </p>

            @if (requiereMotivoItem(target)) {
              <div class="form-grid">
                <label class="motivo-highlight">
                  Motivo de modificación de asignaturas (obligatorio para altas/bajas en este cargo) *
                  <input
                    type="text"
                    [(ngModel)]="asigForm.motivoCambio"
                    placeholder="Indique el motivo para agregar o quitar asignaturas"
                  />
                </label>
              </div>
            }

            @if (target.asignaciones.length > 0) {
              <table class="tabla tabla--compact">
                <thead>
                  <tr>
                    <th>Carrera / Plan</th>
                    <th>Asignatura</th>
                    <th>Modalidad</th>
                    <th>Hs</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of target.asignaciones; track a.id) {
                    <tr>
                      <td>
                        {{ a.carreraSigla || a.carreraNombre }} · {{ a.planEstudioNombre }}
                        @if (a.planEstadoVigencia !== 'VIGENTE') {
                          <span class="badge badge--muted">No vigente</span>
                        }
                      </td>
                      <td>{{ a.actividadNombre }}</td>
                      <td>
                        <span
                          class="badge"
                          [class.badge--clases]="a.modalidadParticipacion === 'DESARROLLO_CLASES'"
                          [class.badge--finales]="a.modalidadParticipacion === 'EVALUACION_FINALES'"
                        >
                          {{ a.modalidadParticipacion === 'DESARROLLO_CLASES' ? 'Desarrollo de clases' : 'Solo exámenes finales' }}
                        </span>
                      </td>
                      <td>{{ a.horasAsignadas ?? '—' }}</td>
                      <td>
                        <button type="button" class="btn-sm btn-danger" [disabled]="guardando()" (click)="eliminarAsignacion(target, a.id)">
                          Quitar
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            <div class="asig-form-box">
              <h4>Agregar asignatura</h4>
              <div class="form-grid">
                <label>
                  Carrera *
                  <select [(ngModel)]="asigForm.carreraId" (ngModelChange)="onCarreraChange($event)">
                    <option value="">Seleccione carrera...</option>
                    @for (c of carreras(); track c.id) {
                      <option [value]="c.id">{{ c.nombre }}</option>
                    }
                  </select>
                </label>

                <label>
                  Plan de Estudio (vigente o no vigente) *
                  <select [(ngModel)]="asigForm.planEstudioId" (ngModelChange)="onPlanChange($event)" [disabled]="!asigForm.carreraId">
                    <option value="">Seleccione plan...</option>
                    @for (p of planesCarrera(); track p.id) {
                      <option [value]="p.id">{{ p.nombrePlan }} ({{ p.estadoVigencia }})</option>
                    }
                  </select>
                </label>

                <label>
                  Asignatura *
                  <select [(ngModel)]="asigForm.actividadCurricularId" (ngModelChange)="onActividadChange($event)" [disabled]="!asigForm.planEstudioId">
                    <option value="">Seleccione asignatura...</option>
                    @for (act of asignaturasPlan(); track act.id) {
                      <option [value]="act.id" [disabled]="act.estadoDictado === 'INACTIVA'">
                        {{ act.nombre }}
                        @if (act.estadoDictado === 'SOLO_EXAMENES_FINALES') { [Solo Finales] }
                        @if (act.estadoDictado === 'INACTIVA') { [INACTIVA - No asignable] }
                      </option>
                    }
                  </select>
                </label>

                <label>
                  Modalidad de Participación *
                  <select
                    [(ngModel)]="asigForm.modalidadParticipacion"
                    [disabled]="actividadSeleccionadaEsSoloFinales()"
                  >
                    <option value="DESARROLLO_CLASES" [disabled]="actividadSeleccionadaEsSoloFinales()">
                      Desarrollo de clases (dictado regular)
                    </option>
                    <option value="EVALUACION_FINALES">
                      Evaluación en exámenes finales (mesa)
                    </option>
                  </select>
                </label>

                <label>
                  Horas semanales en la asignatura
                  <input type="number" min="0" [(ngModel)]="asigForm.horasAsignadas" placeholder="Opcional" />
                </label>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn-sec" (click)="modalAsignaciones.set(null)">Cerrar</button>
                <button type="button" class="btn-pri" [disabled]="guardando()" (click)="agregarAsignacion(target)">
                  {{ guardando() ? 'Agregando...' : '+ Agregar Asignatura' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 5: Excluir / Reactivar / Borrar con Motivo -->
      @if (modalMotivoAccion(); as ctx) {
        <div class="modal-backdrop" (click)="modalMotivoAccion.set(null)">
          <div class="modal" (click)="$event.stopPropagation()">
            <h3>
              @if (ctx.modo === 'EXCLUIR') { Excluir Designación de la Solicitud }
              @else if (ctx.modo === 'REACTIVAR') { Reactivar Designación Excluida }
              @else { Eliminar Designación Nueva }
            </h3>
            <p class="sub-desc">
              {{ ctx.item.docenteApellido }}, {{ ctx.item.docenteNombre }} — {{ ctx.item.cargoNombre }} ({{ ctx.item.horasDedicacion }} hs).
            </p>
            <div class="form-grid">
              <label class="motivo-highlight">
                Motivo del movimiento *
                <textarea
                  rows="3"
                  [(ngModel)]="motivoExclusion"
                  placeholder="Indique el motivo para dejar constancia en la auditoría..."
                ></textarea>
              </label>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-sec" (click)="modalMotivoAccion.set(null)">Cancelar</button>
              <button type="button" class="btn-pri" [disabled]="guardando()" (click)="confirmarMotivoAccion(ctx)">
                {{ guardando() ? 'Procesando...' : 'Confirmar' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 6: Revisión SGA (Aprobar / Observar) -->
      @if (modalRevisionSga(); as modo) {
        <div class="modal-backdrop" (click)="modalRevisionSga.set(null)">
          <div class="modal" (click)="$event.stopPropagation()">
            <h3>
              {{ modo === 'APROBAR' ? 'Aprobar Solicitud (Secretaría de Gestión Académica)' : 'Observar y Devolver Solicitud al Departamento' }}
            </h3>
            <div class="form-grid">
              <label [class.motivo-highlight]="modo === 'OBSERVAR'">
                {{ modo === 'APROBAR' ? 'Observaciones o nota de conformidad (opcional)' : 'Observaciones para el Departamento (obligatorio) *' }}
                <textarea
                  rows="4"
                  [(ngModel)]="observacionesSgaModal"
                  [placeholder]="modo === 'APROBAR' ? 'Opcional...' : 'Detalle las correcciones requeridas para que el Departamento pueda subsanarlas...'"
                ></textarea>
              </label>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-sec" (click)="modalRevisionSga.set(null)">Cancelar</button>
              <button type="button" class="btn-pri" [disabled]="guardando()" (click)="confirmarRevisionSga(modo)">
                {{ guardando() ? 'Procesando...' : (modo === 'APROBAR' ? 'Confirmar Aprobación' : 'Devolver como Observada') }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .desig-page { min-height: calc(100vh - 65px); background: var(--color-background, #e0e1e3); font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 6px; margin-bottom: 16px; font-size: 13px; }
    .alert-floating { position: fixed; top: 18px; right: 24px; z-index: 1200; max-width: 540px; box-shadow: 0 10px 25px rgba(0,0,0,0.16); margin-bottom: 0; }
    .alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .alert.success { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }
    .alert button { background: none; border: none; cursor: pointer; font-weight: 700; color: inherit; }

    /* Module Header Strip */
    .module-header-strip { background: #ffffff; border-bottom: 1px solid #e5e7eb; width: 100%; }
    .module-header-inner { max-width: 1280px; margin: 0 auto; padding: 20px 24px 0; display: flex; flex-direction: column; gap: 14px; }
    .breadcrumb-nav { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #5a4a53; }
    .breadcrumb-link { color: #6a4d5a; text-decoration: none; font-weight: 500; }
    .breadcrumb-link:hover { text-decoration: underline; }
    .breadcrumb-sep { color: #9ca3af; }
    .breadcrumb-current { color: #5a4a53; font-weight: 500; }
    .header-title-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .header-title-block { display: flex; flex-direction: column; gap: 4px; }
    .module-title { margin: 0; font-size: 22px; font-weight: 700; color: #1f1a1d; letter-spacing: -0.01em; }
    .module-subtitle { margin: 0; font-size: 13px; color: #5a4a53; }
    .header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .module-tabs { display: flex; gap: 28px; flex-wrap: wrap; }
    .mtab { background: none; border: none; padding: 6px 0 11px; font-size: 14px; font-weight: 500; color: #5a4a53; cursor: pointer; border-bottom: 3px solid transparent; margin-bottom: -1px; font-family: inherit; }
    .mtab:hover { color: #1f1a1d; }
    .mtab.active { color: #6a4d5a; font-weight: 600; border-bottom-color: #e5b115; }

    /* Workspace & KPI Strip */
    .workspace-container { max-width: 1280px; margin: 0 auto; padding: 24px 24px 48px; display: flex; flex-direction: column; gap: 20px; }
    .kpi-strip { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    @media (max-width: 720px) { .kpi-strip { grid-template-columns: 1fr; } }
    .kpi-card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px 20px; display: flex; flex-direction: column; gap: 5px; }
    .kpi-gold-accent { width: 36px; height: 3px; border-radius: 2px; background: #e5b115; margin-bottom: 2px; }
    .kpi-label { font-size: 11px; font-weight: 600; letter-spacing: 0.03em; color: #5a4a53; }
    .kpi-value { font-size: 22px; font-weight: 700; color: #1f1a1d; }
    .kpi-sub { font-size: 12px; color: #5a4a53; }

    /* Master-Detail Split */
    .master-detail-grid { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 20px; align-items: start; }
    @media (max-width: 980px) { .master-detail-grid { grid-template-columns: 1fr; } }
    .master-card, .detail-card, .panel-card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 18px 20px; }
    .master-card { display: flex; flex-direction: column; gap: 12px; padding: 18px 16px; }
    .master-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .card-heading { margin: 0; font-size: 15px; font-weight: 700; color: #1f1a1d; }
    .compact-select { padding: 5px 8px; border: 1px solid #d1d5db; border-radius: 5px; background: #f5f5f6; font-size: 12px; font-weight: 500; color: #1f1a1d; max-width: 150px; }
    .depto-select { padding: 7px 10px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; font-size: 12px; color: #1f1a1d; width: 100%; }
    .solicitudes-list { display: flex; flex-direction: column; gap: 10px; }
    .sol-item { text-align: left; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px 14px; cursor: pointer; display: flex; flex-direction: column; gap: 5px; font-family: inherit; transition: border-color .15s, background-color .15s; }
    .sol-item:hover { border-color: #826170; }
    .sol-item.selected { background: #f5f0f2; border-color: #826170; border-left: 3px solid #826170; }
    .sol-item__top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .sol-item__title { font-size: 13px; font-weight: 700; color: #1f1a1d; }
    .sol-item.selected .sol-item__title { color: #6a4d5a; }
    .sol-item__meta { font-size: 12px; font-weight: 500; color: #1f1a1d; }
    .sol-item__sub { font-size: 11px; color: #5a4a53; }

    /* Detail Card */
    .detail-card { display: flex; flex-direction: column; gap: 16px; }
    .detail-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .detail-title-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .detail-title { margin: 0; font-size: 17px; font-weight: 700; color: #1f1a1d; }
    .detail-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .sub-desc { margin: 0; font-size: 13px; color: #5a4a53; }
    .sga-banner { padding: 10px 14px; border-radius: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; font-size: 13px; }
    .sga-banner--obs { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .sga-banner--neutral { background: #fdf8e7; border-color: #e5b115; color: #854d0e; }

    .table-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .search-input { width: 320px; max-width: 100%; padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 6px; background: #f5f5f6; font-size: 13px; color: #1f1a1d; font-family: inherit; }
    .search-input:focus { outline: none; border-color: #826170; background: #ffffff; }
    .toolbar-meta { display: flex; align-items: center; gap: 14px; font-size: 12px; font-weight: 500; color: #5a4a53; flex-wrap: wrap; }
    .toggle-excl { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }

    /* Institutional Table */
    .table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 6px; }
    .tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tabla th { text-align: left; padding: 10px 12px; background: #f5f5f6; border-bottom: 1px solid #e5e7eb; color: #5a4a53; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
    .tabla td { padding: 12px; border-bottom: 1px solid #e5e7eb; vertical-align: middle; color: #1f1a1d; }
    .tabla tbody tr:last-child td { border-bottom: none; }
    .tabla--compact td, .tabla--compact th { padding: 8px 10px; }
    .row-excluded { background: #f5f5f6; }
    .row-excluded .doc-name, .row-excluded .cargo-title { color: #5a4a53; }
    .doc-name { font-weight: 600; color: #1f1a1d; font-size: 13px; }
    .doc-meta { font-size: 11px; color: #5a4a53; margin-top: 2px; }
    .cargo-title { font-weight: 500; color: #1f1a1d; font-size: 13px; }
    .text-warn { color: #854d0e; }
    .dist-status { font-size: 13px; font-weight: 600; }
    .dist-status--ok { color: #166534; }
    .dist-status--warn { color: #854d0e; }
    .dist-status--muted { color: #5a4a53; }
    .dist-sub { font-size: 11px; margin-top: 2px; }
    .dist-sub--ok { color: #166534; }
    .dist-sub--warn { color: #854d0e; }
    .asig-list { display: flex; flex-direction: column; gap: 3px; }
    .asig-line { font-size: 12px; color: #1f1a1d; }
    .actions-cell { white-space: nowrap; }
    .btn-link-act { background: none; border: none; padding: 0; font-size: 12px; font-weight: 600; color: #6a4d5a; cursor: pointer; font-family: inherit; }
    .btn-link-act:hover:not(:disabled) { text-decoration: underline; }
    .btn-link-act--danger { color: #991b1b; }
    .btn-link-act:disabled { opacity: .5; cursor: not-allowed; }
    .act-dot { color: #9ca3af; margin: 0 4px; font-size: 12px; }

    /* Institutional Badges (sober UNdeC palette) */
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; border: 1px solid transparent; white-space: nowrap; }
    .badge--estado-borrador { background: #f5f5f6; color: #5a4a53; border-color: #d1d5db; }
    .badge--estado-presentada_sga { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }
    .badge--estado-aprobada { background: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .badge--estado-observada { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
    .badge--muted { background: #f5f5f6; color: #5a4a53; border-color: #d1d5db; }
    .badge--clases { background: #f5f0f2; color: #6a4d5a; border-color: #d9ccd2; }
    .badge--finales { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }

    /* Institutional Buttons */
    .btn-pri { background: #6a4d5a; color: #ffffff; border: 1px solid #6a4d5a; border-radius: 6px; padding: 8px 15px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
    .btn-pri:hover:not(:disabled) { background: #563c49; border-color: #563c49; }
    .btn-pri:disabled, .btn-sec:disabled, .btn-outline-pri:disabled, .btn-outline-ok:disabled, .btn-outline-warn:disabled { opacity: .55; cursor: not-allowed; }
    .btn-sec { background: #ffffff; color: #1f1a1d; border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 14px; font-weight: 500; font-size: 13px; cursor: pointer; font-family: inherit; }
    .btn-sec:hover:not(:disabled) { background: #f5f5f6; border-color: #9ca3af; }
    .btn-outline-pri { background: #ffffff; color: #6a4d5a; border: 1px solid #6a4d5a; border-radius: 6px; padding: 8px 14px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
    .btn-outline-pri:hover:not(:disabled) { background: #f5f0f2; }
    .btn-outline-ok { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; border-radius: 6px; padding: 8px 14px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
    .btn-outline-warn { background: #fdf8e7; color: #854d0e; border: 1px solid #e5b115; border-radius: 6px; padding: 8px 14px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
    .btn-sm { background: #ffffff; color: #1f1a1d; border: 1px solid #d1d5db; border-radius: 5px; padding: 4px 9px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .btn-sm:hover { background: #f5f5f6; border-color: #6a4d5a; }
    .btn-danger { color: #991b1b; border-color: #fecaca; }
    .btn-danger:hover { background: #fef2f2; }

    .empty-box { text-align: center; padding: 28px 16px; color: #5a4a53; font-size: 13px; }
    .muted { color: #5a4a53; font-size: 13px; }
    .muted-sm { color: #6b7280; font-size: 12px; font-style: italic; }
    .nowrap { white-space: nowrap; }
    .diff-old { color: #991b1b; font-size: 12px; }
    .diff-new { color: #166534; font-size: 12px; }

    /* Modals */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(17, 24, 39, 0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .modal { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 24px; width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; }
    .modal--wide { max-width: 780px; }
    .modal h3 { margin: 0 0 12px; color: #1f1a1d; font-size: 18px; }
    .form-grid { display: flex; flex-direction: column; gap: 12px; margin: 14px 0; }
    .form-grid label, .dist-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: #1f1a1d; }
    .form-grid input[type="text"], .form-grid input[type="number"], .form-grid select, .form-grid textarea, .dist-grid input { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; font-weight: 400; font-family: inherit; }
    .chk-box { flex-direction: row !important; align-items: flex-start; gap: 10px !important; background: #f5f0f2; border: 1px solid #e5e7eb; padding: 10px 12px; border-radius: 6px; font-weight: 400 !important; }
    .chk-box input { margin-top: 3px; }
    .motivo-highlight { background: #fdf8e7; border: 1px solid #e5b115; padding: 10px; border-radius: 6px; }
    .dist-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 14px 0; }
    .preview-cap { padding: 10px 12px; border-radius: 6px; background: #f0fdf4; color: #166534; font-size: 13px; margin-top: 8px; border: 1px solid #bbf7d0; }
    .preview-cap--warn { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }
    .preview-cap--over { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
    .asig-form-box { margin-top: 16px; padding-top: 14px; border-top: 1px solid #e5e7eb; }
    .asig-form-box h4 { margin: 0 0 8px; font-size: 15px; color: #1f1a1d; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaSolicitudesDesignacionComponent implements OnInit {
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly solicitudService = inject(SolicitudDesignacionService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly datosCentralesService = inject(DatosCentralesService);
  private readonly estructuraService = inject(EstructuraService);
  private readonly planEstudioService = inject(PlanEstudioService);

  private readonly session = toSignal(this.auth.currentSession$, { initialValue: this.auth.currentSession });

  readonly departamentos = signal<DepartamentoAcademico[]>([]);
  readonly periodos = signal<PeriodoAcademico[]>([]);
  readonly cargos = signal<CargoDocente[]>([]);
  readonly dedicaciones = signal<DedicacionDocente[]>([]);
  readonly tiposDesignacion = signal<TipoDesignacionDocente[]>([]);
  readonly docentes = signal<CuerpoAcademicoMaestro[]>([]);
  readonly carreras = signal<CarreraResponse[]>([]);
  readonly planesCarrera = signal<PlanEstudioMaestro[]>([]);
  readonly asignaturasPlan = signal<ActividadCurricularPlan[]>([]);

  readonly filtroPeriodoId = signal<string>('');
  readonly filtroDepartamentoId = signal<string>('');
  readonly busquedaDocente = signal<string>('');
  readonly mostrarExcluidos = signal<boolean>(true);
  readonly tabDetalle = signal<TabDetalle>('DESIGNACIONES');

  readonly solicitudes = signal<SolicitudDesignacionResumen[]>([]);
  readonly solicitudSeleccionada = signal<SolicitudDesignacionDetalle | null>(null);
  readonly consolidadoPeriodo = signal<VistaConsolidadaPeriodo | null>(null);
  readonly cargandoLista = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly guardando = signal(false);
  readonly exportando = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly modalNuevaSolicitud = signal(false);
  readonly modalDesignacion = signal(false);
  readonly editandoDesignacionItem = signal<DesignacionDocenteItem | null>(null);
  readonly modalDistribucion = signal<DesignacionDocenteItem | null>(null);
  readonly modalAsignaciones = signal<DesignacionDocenteItem | null>(null);
  readonly modalMotivoAccion = signal<{ item: DesignacionDocenteItem; modo: ModoMotivoAccion } | null>(null);
  readonly modalRevisionSga = signal<'APROBAR' | 'OBSERVAR' | null>(null);

  motivoExclusion = '';
  observacionesSgaModal = '';

  nuevaSolForm: {
    departamentoAcademicoId: string;
    periodoAcademicoId: string;
    tipoSolicitud: TipoSolicitudDesignacion;
    clonarPeriodoAnterior: boolean;
    observacionesDepartamento: string;
  } = {
    departamentoAcademicoId: '',
    periodoAcademicoId: '',
    tipoSolicitud: 'ANUAL',
    clonarPeriodoAnterior: true,
    observacionesDepartamento: '',
  };

  desigForm = {
    docenteId: '',
    cargoDocenteId: '',
    dedicacionDocenteId: '',
    tipoDesignacionId: '',
    nroDesignacionMapuche: '',
    observaciones: '',
    motivoCambio: '',
    designacionReemplazadaId: '',
  };

  distForm = {
    horasClases: 0,
    horasInvestigacion: 0,
    horasExtension: 0,
    horasGestion: 0,
    horasDireccionTesis: 0,
    horasOtras: 0,
    motivoCambio: '',
  };

  asigForm: {
    carreraId: string;
    planEstudioId: string;
    actividadCurricularId: string;
    modalidadParticipacion: ModalidadParticipacionDocente;
    horasAsignadas: number | null;
    observaciones: string;
    motivoCambio: string;
  } = {
    carreraId: '',
    planEstudioId: '',
    actividadCurricularId: '',
    modalidadParticipacion: 'DESARROLLO_CLASES',
    horasAsignadas: null,
    observaciones: '',
    motivoCambio: '',
  };

  readonly canManage = computed(() => {
    const roles = this.session()?.user?.roleCodes ?? [];
    return roles.includes('AEA') || roles.includes('SECRETARIA_ACADEMICA') || roles.includes('DIRECTOR_DEPARTAMENTO');
  });

  readonly canReviewSga = computed(() => {
    const roles = this.session()?.user?.roleCodes ?? [];
    return roles.includes('AEA') || roles.includes('SECRETARIA_ACADEMICA');
  });

  readonly esSoloDirectorDepto = computed(() => {
    const roles = this.session()?.user?.roleCodes ?? [];
    const institucional =
      roles.includes('AEA') ||
      roles.includes('SECRETARIA_ACADEMICA') ||
      roles.includes('CONSULTA_INSTITUCIONAL') ||
      roles.includes('DIRECTOR_ESCUELA') ||
      roles.includes('DIRECTOR_CARRERA');
    return !institucional && roles.includes('DIRECTOR_DEPARTAMENTO');
  });

  readonly docentesDisponibles = computed(() => {
    const detalle = this.solicitudSeleccionada();
    const todos = this.docentes();
    if (!detalle) return todos;
    const delDepto = todos.filter((d) => d.departamentoAcademicoId === detalle.departamentoAcademicoId);
    return this.canReviewSga() ? todos : delDepto;
  });

  readonly subtituloContexto = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (sel) {
      return `${sel.departamentoDenominacion} · ${sel.periodoDenominacion}`;
    }
    const depto = this.departamentos().find((d) => d.id === this.filtroDepartamentoId());
    const per = this.periodos().find((p) => p.id === this.filtroPeriodoId());
    const parts: string[] = [];
    if (depto) parts.push(depto.denominacion);
    if (per) parts.push(per.denominacion);
    return parts.length > 0 ? parts.join(' · ') : 'Gestión de solicitudes anuales y extraordinarias por período académico';
  });

  readonly docentesDesignadosCount = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (!sel) return 0;
    const ids = new Set(sel.designaciones.filter((d) => d.estadoItem !== 'EXCLUIDO').map((d) => d.docenteId));
    return ids.size;
  });

  readonly cargosActivosCount = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (!sel) return 0;
    return sel.designaciones.filter((d) => d.estadoItem !== 'EXCLUIDO').length;
  });

  readonly cargosSinDistribuirCount = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (!sel) return 0;
    return sel.designaciones.filter((d) => d.estadoItem !== 'EXCLUIDO' && d.tieneAlertaHorasSinDistribuir).length;
  });

  readonly excluidosCount = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (!sel) return 0;
    return sel.designaciones.filter((d) => d.estadoItem === 'EXCLUIDO').length;
  });

  readonly designacionesFiltradas = computed(() => {
    const sel = this.solicitudSeleccionada();
    if (!sel) return [];
    const q = this.busquedaDocente().trim().toLowerCase();
    const incluirExcl = this.mostrarExcluidos();
    return sel.designaciones.filter((item) => {
      if (!incluirExcl && item.estadoItem === 'EXCLUIDO') return false;
      if (!q) return true;
      const haystack = `${item.docenteApellido} ${item.docenteNombre} ${item.docenteDni} ${item.cargoNombre}`.toLowerCase();
      return haystack.includes(q);
    });
  });

  puedeEditarSolicitud(detalle: SolicitudDesignacionDetalle): boolean {
    if (!detalle.editable) return false;
    if (this.canReviewSga()) return true;
    const roles = this.session()?.user?.roleCodes ?? [];
    const miDepto = this.session()?.user?.departamentoAcademicoId ?? null;
    return roles.includes('DIRECTOR_DEPARTAMENTO') && miDepto === detalle.departamentoAcademicoId;
  }

  cargosVigentesDocenteSeleccionado(): DesignacionDocenteItem[] {
    const cons = this.consolidadoPeriodo();
    if (!cons || !this.desigForm.docenteId) return [];
    return cons.designacionesVigentes.filter((d) => d.docenteId === this.desigForm.docenteId);
  }

  abrirTabConsolidadoActual(): void {
    const det = this.solicitudSeleccionada();
    this.tabDetalle.set('CONSOLIDADO');
    if (det) {
      this.cargarConsolidado(det);
    }
  }

  abrirTabConsolidado(detalle: SolicitudDesignacionDetalle): void {
    this.tabDetalle.set('CONSOLIDADO');
    this.cargarConsolidado(detalle);
  }

  private cargarConsolidado(detalle: SolicitudDesignacionDetalle): void {
    this.solicitudService
      .obtenerConsolidado(detalle.periodoAcademicoId, detalle.departamentoAcademicoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => this.consolidadoPeriodo.set(c),
        error: () => this.consolidadoPeriodo.set(null),
      });
  }

  ngOnInit(): void {
    const initialTab = this.route.snapshot.data?.['initialTab'] as TabDetalle | undefined;
    if (initialTab) {
      this.tabDetalle.set(initialTab);
    }

    const userDepto = this.session()?.user?.departamentoAcademicoId ?? '';
    if (this.esSoloDirectorDepto() && userDepto) {
      this.filtroDepartamentoId.set(userDepto);
    }

    this.parametrosService
      .obtenerCatalogos(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cat) => {
          this.departamentos.set(cat.departamentos);
          this.periodos.set(cat.periodos);
          this.cargos.set(cat.cargos);
          this.dedicaciones.set(cat.dedicaciones);
          this.tiposDesignacion.set(cat.tiposDesignacion);
          const actual = cat.periodos.find((p) => p.esActual);
          if (actual) {
            this.filtroPeriodoId.set(actual.id);
          }
          this.cargarSolicitudes();
        },
        error: () => this.mostrarError('No se pudieron cargar los catálogos docentes.'),
      });

    this.datosCentralesService
      .getCuerpoAcademico(undefined, undefined, undefined, false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.docentes.set(list) });

    this.estructuraService
      .listarCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.carreras.set(list) });
  }

  cargarSolicitudes(): void {
    this.cargandoLista.set(true);
    this.solicitudService
      .listarSolicitudes(this.filtroPeriodoId() || null, this.filtroDepartamentoId() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.solicitudes.set(list);
          this.cargandoLista.set(false);
          const sel = this.solicitudSeleccionada();
          if (sel && list.some((s) => s.id === sel.id)) {
            this.seleccionarSolicitud(sel.id);
          } else if (list.length > 0) {
            this.seleccionarSolicitud(list[0].id);
          } else {
            this.solicitudSeleccionada.set(null);
          }
        },
        error: (err) => {
          this.cargandoLista.set(false);
          this.mostrarError(err?.error?.error ?? 'Error al cargar las solicitudes de designación.');
        },
      });
  }

  seleccionarSolicitud(solicitudId: string): void {
    this.cargandoDetalle.set(true);
    this.solicitudService
      .obtenerDetalle(solicitudId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (det) => {
          this.solicitudSeleccionada.set(det);
          this.cargandoDetalle.set(false);
          if (det.tipoSolicitud === 'EXTRAORDINARIA' || this.tabDetalle() === 'CONSOLIDADO') {
            this.cargarConsolidado(det);
          }
          const modAsig = this.modalAsignaciones();
          if (modAsig) {
            const actualizado = det.designaciones.find((d) => d.id === modAsig.id) ?? null;
            this.modalAsignaciones.set(actualizado);
          }
        },
        error: (err) => {
          this.cargandoDetalle.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo cargar el detalle de la solicitud.');
        },
      });
  }

  requiereMotivoItem(item: DesignacionDocenteItem | null): boolean {
    const det = this.solicitudSeleccionada();
    if (!det) return false;
    if (det.estado === 'OBSERVADA') return true;
    return !!item && (!!item.designacionOrigenId || item.estadoItem === 'REPLICADO');
  }

  requiereMotivoModalCargo(): boolean {
    return !!this.desigForm.designacionReemplazadaId || this.requiereMotivoItem(this.editandoDesignacionItem());
  }

  abrirModalNuevaSolicitud(): void {
    const userDepto = this.session()?.user?.departamentoAcademicoId ?? '';
    this.nuevaSolForm = {
      departamentoAcademicoId: !this.canReviewSga() ? userDepto : this.filtroDepartamentoId(),
      periodoAcademicoId: this.filtroPeriodoId() || (this.periodos().find((p) => p.esActual)?.id ?? ''),
      tipoSolicitud: 'ANUAL',
      clonarPeriodoAnterior: true,
      observacionesDepartamento: '',
    };
    this.modalNuevaSolicitud.set(true);
  }

  crearSolicitud(): void {
    if (!this.nuevaSolForm.departamentoAcademicoId || !this.nuevaSolForm.periodoAcademicoId) {
      this.mostrarError('Debe seleccionar Departamento Académico y Período Académico.');
      return;
    }
    this.guardando.set(true);
    this.solicitudService
      .crearSolicitud({
        departamentoAcademicoId: this.nuevaSolForm.departamentoAcademicoId,
        periodoAcademicoId: this.nuevaSolForm.periodoAcademicoId,
        tipoSolicitud: this.nuevaSolForm.tipoSolicitud,
        clonarPeriodoAnterior:
          this.nuevaSolForm.tipoSolicitud === 'ANUAL' ? this.nuevaSolForm.clonarPeriodoAnterior : false,
        observacionesDepartamento: this.nuevaSolForm.observacionesDepartamento || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (det) => {
          this.guardando.set(false);
          this.modalNuevaSolicitud.set(false);
          this.solicitudSeleccionada.set(det);
          if (this.filtroPeriodoId() && this.filtroPeriodoId() !== det.periodoAcademicoId) {
            this.filtroPeriodoId.set(det.periodoAcademicoId);
          }
          if (this.filtroDepartamentoId() && this.filtroDepartamentoId() !== det.departamentoAcademicoId) {
            this.filtroDepartamentoId.set(det.departamentoAcademicoId);
          }
          const msgClon =
            det.solicitudOrigenId && det.tipoSolicitud === 'ANUAL'
              ? ` Se replicaron ${det.designaciones.length} designación(es) desde el período anterior.`
              : '';
          this.mostrarExito(`Solicitud creada en estado BORRADOR.${msgClon}`);
          this.cargarSolicitudes();
        },
        error: (err) => {
          this.guardando.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo crear la solicitud.');
        },
      });
  }

  presentarASga(detalle: SolicitudDesignacionDetalle): void {
    if (!confirm('¿Presentar formalmente esta solicitud a Secretaría de Gestión Académica? Pasará a estado PRESENTADA_SGA.')) {
      return;
    }
    this.guardando.set(true);
    this.solicitudService
      .presentarSolicitud(detalle.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (det) => {
          this.guardando.set(false);
          this.solicitudSeleccionada.set(det);
          this.mostrarExito('Solicitud presentada a Secretaría de Gestión Académica.');
          this.cargarSolicitudes();
        },
        error: (err) => {
          this.guardando.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo presentar la solicitud a SGA.');
        },
      });
  }

  abrirModalRevisionSga(modo: 'APROBAR' | 'OBSERVAR'): void {
    this.observacionesSgaModal = '';
    this.modalRevisionSga.set(modo);
  }

  confirmarRevisionSga(modo: 'APROBAR' | 'OBSERVAR'): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (modo === 'OBSERVAR' && !this.observacionesSgaModal.trim()) {
      this.mostrarError('Debe ingresar las observaciones de SGA para devolver la solicitud.');
      return;
    }
    this.guardando.set(true);
    const obs = { observacionesSga: this.observacionesSgaModal.trim() || null };
    const req$ =
      modo === 'APROBAR'
        ? this.solicitudService.aprobarSolicitud(detalle.id, obs)
        : this.solicitudService.observarSolicitud(detalle.id, obs);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (det) => {
        this.guardando.set(false);
        this.modalRevisionSga.set(null);
        this.solicitudSeleccionada.set(det);
        this.mostrarExito(
          modo === 'APROBAR'
            ? 'Solicitud APROBADA por Secretaría de Gestión Académica.'
            : 'Solicitud devuelta como OBSERVADA al Departamento.'
        );
        this.cargarSolicitudes();
      },
      error: (err) => {
        this.guardando.set(false);
        this.mostrarError(err?.error?.error ?? 'No se pudo registrar la revisión SGA.');
      },
    });
  }

  abrirModalDesignacion(item: DesignacionDocenteItem | null): void {
    if (item) {
      this.editandoDesignacionItem.set(item);
      this.desigForm = {
        docenteId: item.docenteId,
        cargoDocenteId: item.cargoDocenteId,
        dedicacionDocenteId: item.dedicacionDocenteId,
        tipoDesignacionId: item.tipoDesignacionId,
        nroDesignacionMapuche: item.nroDesignacionMapuche ?? '',
        observaciones: item.observaciones ?? '',
        motivoCambio: '',
        designacionReemplazadaId: '',
      };
    } else {
      this.editandoDesignacionItem.set(null);
      this.desigForm = {
        docenteId: '',
        cargoDocenteId: '',
        dedicacionDocenteId: '',
        tipoDesignacionId: '',
        nroDesignacionMapuche: '',
        observaciones: '',
        motivoCambio: '',
        designacionReemplazadaId: '',
      };
    }
    this.modalDesignacion.set(true);
  }

  docenteYaEnSolicitudActual(): boolean {
    const detalle = this.solicitudSeleccionada();
    return !!detalle?.designaciones.some((d) => d.docenteId === this.desigForm.docenteId && d.estadoItem !== 'EXCLUIDO');
  }

  horasProyectadasDocente(): number {
    const detalle = this.solicitudSeleccionada();
    const ded = this.dedicaciones().find((d) => d.id === this.desigForm.dedicacionDocenteId);
    const horasNuevas = ded?.horasSemanales ?? 0;
    if (!detalle || !this.desigForm.docenteId) return horasNuevas;

    const editItem = this.editandoDesignacionItem();
    const existente =
      detalle.designaciones.find(
        (d) => d.docenteId === this.desigForm.docenteId && d.estadoItem !== 'EXCLUIDO'
      ) ??
      this.consolidadoPeriodo()?.designacionesVigentes.find(
        (d) => d.docenteId === this.desigForm.docenteId
      );
    const totalActualDocente = existente?.totalHorasDocentePeriodo ?? 0;
    const horasEditando = editItem && editItem.estadoItem !== 'EXCLUIDO' ? editItem.horasDedicacion : 0;
    const horasReemplazadas = this.desigForm.designacionReemplazadaId
      ? (this.cargosVigentesDocenteSeleccionado().find((d) => d.id === this.desigForm.designacionReemplazadaId)?.horasDedicacion ?? 0)
      : 0;
    return totalActualDocente - horasEditando - horasReemplazadas + horasNuevas;
  }

  guardarDesignacion(): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (!this.desigForm.docenteId || !this.desigForm.cargoDocenteId || !this.desigForm.dedicacionDocenteId || !this.desigForm.tipoDesignacionId) {
      this.mostrarError('Complete Docente, Cargo, Dedicación y Tipo de Designación.');
      return;
    }
    if (this.requiereMotivoModalCargo() && !this.desigForm.motivoCambio.trim()) {
      this.mostrarError('Debe informar el motivo del cambio.');
      return;
    }

    this.guardando.set(true);
    const payload = {
      docenteId: this.desigForm.docenteId,
      cargoDocenteId: this.desigForm.cargoDocenteId,
      dedicacionDocenteId: this.desigForm.dedicacionDocenteId,
      tipoDesignacionId: this.desigForm.tipoDesignacionId,
      nroDesignacionMapuche: this.desigForm.nroDesignacionMapuche || null,
      observaciones: this.desigForm.observaciones || null,
      motivoCambio: this.desigForm.motivoCambio.trim() || null,
      designacionReemplazadaId: this.desigForm.designacionReemplazadaId || null,
    };

    const editItem = this.editandoDesignacionItem();
    const req$ = editItem
      ? this.solicitudService.actualizarDesignacion(detalle.id, editItem.id, payload)
      : this.solicitudService.agregarDesignacion(detalle.id, payload);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalDesignacion.set(false);
        this.mostrarExito(editItem ? 'Designación actualizada y auditada.' : 'Designación agregada a la solicitud.');
        this.cargarSolicitudes();
      },
      error: (err) => {
        this.guardando.set(false);
        this.mostrarError(err?.error?.error ?? 'No se pudo guardar la designación.');
      },
    });
  }

  abrirModalMotivoAccion(item: DesignacionDocenteItem, modo: ModoMotivoAccion): void {
    this.motivoExclusion = '';
    this.modalMotivoAccion.set({ item, modo });
  }

  solicitarEliminarDesignacion(item: DesignacionDocenteItem): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (detalle.estado === 'OBSERVADA') {
      this.abrirModalMotivoAccion(item, 'BORRAR');
      return;
    }
    if (!confirm(`¿Eliminar definitivamente la designación nueva de ${item.docenteApellido}, ${item.docenteNombre}?`)) {
      return;
    }
    this.guardando.set(true);
    this.solicitudService
      .eliminarDesignacion(detalle.id, item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.mostrarExito('Designación eliminada.');
          this.cargarSolicitudes();
        },
        error: (err) => {
          this.guardando.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo eliminar la designación.');
        },
      });
  }

  confirmarMotivoAccion(ctx: { item: DesignacionDocenteItem; modo: ModoMotivoAccion }): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    const motivo = this.motivoExclusion.trim();
    const exige =
      ctx.modo === 'EXCLUIR' ||
      detalle.estado === 'OBSERVADA' ||
      (ctx.modo === 'REACTIVAR' && !!ctx.item.designacionOrigenId);
    if (exige && !motivo) {
      this.mostrarError('Debe indicar el motivo del movimiento para registrar la auditoría.');
      return;
    }

    this.guardando.set(true);
    if (ctx.modo === 'EXCLUIR') {
      this.solicitudService
        .excluirDesignacion(detalle.id, ctx.item.id, { motivo })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.guardando.set(false);
            this.modalMotivoAccion.set(null);
            this.mostrarExito('Designación marcada como EXCLUIDA conservando historial.');
            this.cargarSolicitudes();
          },
          error: (err) => {
            this.guardando.set(false);
            this.mostrarError(err?.error?.error ?? 'No se pudo excluir la designación.');
          },
        });
    } else if (ctx.modo === 'REACTIVAR') {
      this.solicitudService
        .reactivarDesignacion(detalle.id, ctx.item.id, { motivo: motivo || null })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.guardando.set(false);
            this.modalMotivoAccion.set(null);
            this.mostrarExito('Designación reactivada.');
            this.cargarSolicitudes();
          },
          error: (err) => {
            this.guardando.set(false);
            this.mostrarError(err?.error?.error ?? 'No se pudo reactivar la designación.');
          },
        });
    } else {
      this.solicitudService
        .eliminarDesignacion(detalle.id, ctx.item.id, motivo || null)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.guardando.set(false);
            this.modalMotivoAccion.set(null);
            this.mostrarExito('Designación eliminada y auditada.');
            this.cargarSolicitudes();
          },
          error: (err) => {
            this.guardando.set(false);
            this.mostrarError(err?.error?.error ?? 'No se pudo eliminar la designación.');
          },
        });
    }
  }

  abrirModalDistribucion(item: DesignacionDocenteItem): void {
    this.distForm = {
      horasClases: item.horasClases ?? 0,
      horasInvestigacion: item.horasInvestigacion ?? 0,
      horasExtension: item.horasExtension ?? 0,
      horasGestion: item.horasGestion ?? 0,
      horasDireccionTesis: item.horasDireccionTesis ?? 0,
      horasOtras: item.horasOtras ?? 0,
      motivoCambio: '',
    };
    this.modalDistribucion.set(item);
  }

  tieneNegativosDistribucion(): boolean {
    return (
      Number(this.distForm.horasClases) < 0 ||
      Number(this.distForm.horasInvestigacion) < 0 ||
      Number(this.distForm.horasExtension) < 0 ||
      Number(this.distForm.horasGestion) < 0 ||
      Number(this.distForm.horasDireccionTesis) < 0 ||
      Number(this.distForm.horasOtras) < 0
    );
  }

  sumaDistribucionModal(): number {
    return (
      (Number(this.distForm.horasClases) || 0) +
      (Number(this.distForm.horasInvestigacion) || 0) +
      (Number(this.distForm.horasExtension) || 0) +
      (Number(this.distForm.horasGestion) || 0) +
      (Number(this.distForm.horasDireccionTesis) || 0) +
      (Number(this.distForm.horasOtras) || 0)
    );
  }

  guardarDistribucion(item: DesignacionDocenteItem): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (this.requiereMotivoItem(item) && !this.distForm.motivoCambio.trim()) {
      this.mostrarError('Debe indicar el motivo del cambio horario.');
      return;
    }
    this.guardando.set(true);
    this.solicitudService
      .actualizarDistribucion(detalle.id, item.id, {
        horasClases: Number(this.distForm.horasClases) || 0,
        horasInvestigacion: Number(this.distForm.horasInvestigacion) || 0,
        horasExtension: Number(this.distForm.horasExtension) || 0,
        horasGestion: Number(this.distForm.horasGestion) || 0,
        horasDireccionTesis: Number(this.distForm.horasDireccionTesis) || 0,
        horasOtras: Number(this.distForm.horasOtras) || 0,
        motivoCambio: this.distForm.motivoCambio.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.modalDistribucion.set(null);
          this.mostrarExito('Distribución horaria guardada.');
          this.cargarSolicitudes();
        },
        error: (err) => {
          this.guardando.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo guardar la distribución horaria.');
        },
      });
  }

  abrirModalAsignaciones(item: DesignacionDocenteItem): void {
    this.asigForm = {
      carreraId: '',
      planEstudioId: '',
      actividadCurricularId: '',
      modalidadParticipacion: 'DESARROLLO_CLASES',
      horasAsignadas: null,
      observaciones: '',
      motivoCambio: '',
    };
    this.planesCarrera.set([]);
    this.asignaturasPlan.set([]);
    this.modalAsignaciones.set(item);
  }

  onCarreraChange(carreraId: string): void {
    this.asigForm.planEstudioId = '';
    this.asigForm.actividadCurricularId = '';
    this.planesCarrera.set([]);
    this.asignaturasPlan.set([]);
    if (!carreraId) return;
    this.datosCentralesService
      .getPlanesEstudio(carreraId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (planes) => this.planesCarrera.set(planes) });
  }

  onPlanChange(planId: string): void {
    this.asigForm.actividadCurricularId = '';
    this.asignaturasPlan.set([]);
    if (!planId) return;
    this.planEstudioService
      .listarAsignaturas(planId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (asigs) => this.asignaturasPlan.set(asigs) });
  }

  onActividadChange(actividadId: string): void {
    const act = this.asignaturasPlan().find((a) => a.id === actividadId);
    if (act?.estadoDictado === 'SOLO_EXAMENES_FINALES') {
      this.asigForm.modalidadParticipacion = 'EVALUACION_FINALES';
    } else if (act?.estadoDictado === 'ACTIVA') {
      this.asigForm.modalidadParticipacion = 'DESARROLLO_CLASES';
    }
  }

  actividadSeleccionadaEsSoloFinales(): boolean {
    const act = this.asignaturasPlan().find((a) => a.id === this.asigForm.actividadCurricularId);
    return act?.estadoDictado === 'SOLO_EXAMENES_FINALES';
  }

  agregarAsignacion(item: DesignacionDocenteItem): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (!this.asigForm.carreraId || !this.asigForm.planEstudioId || !this.asigForm.actividadCurricularId) {
      this.mostrarError('Seleccione Carrera, Plan de Estudio y Asignatura.');
      return;
    }
    if (this.requiereMotivoItem(item) && !this.asigForm.motivoCambio.trim()) {
      this.mostrarError('Debe indicar el motivo para agregar asignaturas en este cargo.');
      return;
    }
    this.guardando.set(true);
    this.solicitudService
      .agregarAsignacion(detalle.id, item.id, {
        carreraId: this.asigForm.carreraId,
        planEstudioId: this.asigForm.planEstudioId,
        actividadCurricularId: this.asigForm.actividadCurricularId,
        modalidadParticipacion: this.asigForm.modalidadParticipacion,
        horasAsignadas: this.asigForm.horasAsignadas,
        observaciones: this.asigForm.observaciones || null,
        motivoCambio: this.asigForm.motivoCambio.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.asigForm.actividadCurricularId = '';
          this.asigForm.horasAsignadas = null;
          this.mostrarExito('Asignatura asignada correctamente.');
          this.seleccionarSolicitud(detalle.id);
        },
        error: (err) => {
          this.guardando.set(false);
          this.mostrarError(err?.error?.error ?? 'No se pudo asignar la asignatura.');
        },
      });
  }

  eliminarAsignacion(item: DesignacionDocenteItem, asignacionId: string): void {
    const detalle = this.solicitudSeleccionada();
    if (!detalle) return;
    if (this.requiereMotivoItem(item) && !this.asigForm.motivoCambio.trim()) {
      this.mostrarError('Indique primero el motivo del cambio arriba antes de quitar la asignatura.');
      return;
    }
    this.solicitudService
      .eliminarAsignacion(detalle.id, item.id, asignacionId, this.asigForm.motivoCambio.trim() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.mostrarExito('Asignación quitada.');
          this.seleccionarSolicitud(detalle.id);
        },
        error: (err) => this.mostrarError(err?.error?.error ?? 'No se pudo quitar la asignación.'),
      });
  }

  etiquetaEstado(estado: string): string {
    switch (estado) {
      case 'BORRADOR':
        return 'Borrador';
      case 'PRESENTADA_SGA':
        return 'Presentada SGA';
      case 'APROBADA':
        return 'Aprobada';
      case 'OBSERVADA':
        return 'Observada';
      default:
        return estado;
    }
  }

  etiquetaEstadoItem(estado: string): string {
    switch (estado) {
      case 'NUEVO':
        return 'Nuevo';
      case 'REPLICADO':
        return 'Replicado';
      case 'MODIFICADO':
        return 'Modificado';
      case 'EXCLUIDO':
        return 'Excluido';
      default:
        return estado;
    }
  }

  etiquetaEvento(ev: string): string {
    switch (ev) {
      case 'CREACION':
        return 'Creación';
      case 'CLONACION_PERIODO_ANTERIOR':
        return 'Clonación período anterior';
      case 'ALTA_DESIGNACION':
        return 'Alta de cargo';
      case 'MODIFICACION_DESIGNACION':
        return 'Modificación de cargo';
      case 'MODIFICACION_DISTRIBUCION':
        return 'Distribución horaria';
      case 'EXCLUSION_DESIGNACION':
        return 'Exclusión de cargo';
      case 'REACTIVACION_DESIGNACION':
        return 'Reactivación de cargo';
      case 'ALTA_ASIGNACION':
        return 'Alta de asignatura';
      case 'BAJA_ASIGNACION':
        return 'Baja de asignatura';
      case 'PRESENTACION_SGA':
        return 'Presentación a SGA';
      case 'APROBACION_SGA':
        return 'Aprobación SGA';
      case 'OBSERVACION_SGA':
        return 'Observación SGA';
      default:
        return ev;
    }
  }

  private mostrarExito(msg: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(msg);
  }

  private mostrarError(msg: string): void {
    this.successMessage.set(null);
    this.errorMessage.set(msg);
  }

  exportarPdf(detalle: SolicitudDesignacionDetalle): void {
    this.exportando.set(true);
    this.solicitudService
      .descargarPdf(detalle.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          this.exportando.set(false);
          this.dispararDescarga(
            blob,
            `solicitud_designacion_${detalle.departamentoCodigo}_${detalle.periodoCodigo}.pdf`
          );
        },
        error: () => {
          this.exportando.set(false);
          this.mostrarError('No se pudo generar el PDF de la solicitud.');
        },
      });
  }

  exportarExcel(detalle: SolicitudDesignacionDetalle): void {
    this.exportando.set(true);
    this.solicitudService
      .descargarExcel(detalle.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          this.exportando.set(false);
          this.dispararDescarga(
            blob,
            `solicitud_designacion_${detalle.departamentoCodigo}_${detalle.periodoCodigo}.xlsx`
          );
        },
        error: () => {
          this.exportando.set(false);
          this.mostrarError('No se pudo generar la planilla Excel (.xlsx) de la solicitud.');
        },
      });
  }

  private dispararDescarga(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
