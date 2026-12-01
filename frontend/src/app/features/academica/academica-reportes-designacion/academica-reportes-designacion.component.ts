import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/auth/auth';
import {
  CargoDocente,
  DedicacionDocente,
  DepartamentoAcademico,
  PeriodoAcademico,
} from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import {
  ComparacionPeriodosDesignacion,
  ModalidadParticipacionDocente,
  ReporteDesignacionConsulta,
} from '../../../core/designacion/solicitud-designacion.models';
import { SolicitudDesignacionService } from '../../../core/designacion/solicitud-designacion.service';
import { CarreraResponse, EstructuraService } from '../../../core/estructura/estructura.service';
import { SubnavAcademicaComponent } from '../subnav-academica/subnav-academica.component';

type TabReporte = 'CONSULTA' | 'COMPARADOR';

@Component({
  selector: 'app-academica-reportes-designacion',
  standalone: true,
  imports: [CommonModule, FormsModule, SubnavAcademicaComponent],
  template: `
    <div [class.acad-wrap]="!embedded()">
      @if (!embedded()) {
        <app-subnav-academica seccionActual="Reportes y Comparador"></app-subnav-academica>
      }

      @if (errorMessage()) {
        <div class="alert error">
          <span>{{ errorMessage() }}</span>
          <button type="button" (click)="errorMessage.set(null)">✕</button>
        </div>
      }

      <section class="panel">
        <div class="inner-tabs">
          <button type="button" class="itab" [class.on]="tab() === 'CONSULTA'" (click)="tab.set('CONSULTA')">
            Consultas e Informes
          </button>
          <button type="button" class="itab" [class.on]="tab() === 'COMPARADOR'" (click)="tab.set('COMPARADOR')">
            Comparador entre Períodos
          </button>
        </div>

        @if (tab() === 'CONSULTA') {
          <div class="filters-grid">
            <label>
              Período Académico
              <select [ngModel]="filtroPeriodoId()" (ngModelChange)="filtroPeriodoId.set($event); ejecutarConsulta()">
                <option value="">Todos los períodos</option>
                @for (p of periodos(); track p.id) {
                  <option [value]="p.id">{{ p.denominacion }} ({{ p.anio }})</option>
                }
              </select>
            </label>

            <label>
              Departamento Académico
              <select
                [ngModel]="filtroDeptoId()"
                (ngModelChange)="filtroDeptoId.set($event); ejecutarConsulta()"
                [disabled]="esSoloDirectorDepto()"
              >
                @if (!esSoloDirectorDepto()) {
                  <option value="">Todos los departamentos</option>
                }
                @for (d of departamentos(); track d.id) {
                  <option [value]="d.id">{{ d.denominacion }} ({{ d.codigo }})</option>
                }
              </select>
            </label>

            <label>
              Cargo Docente
              <select [ngModel]="filtroCargoId()" (ngModelChange)="filtroCargoId.set($event); ejecutarConsulta()">
                <option value="">Todos los cargos</option>
                @for (c of cargos(); track c.id) {
                  <option [value]="c.id">{{ c.nombre }}</option>
                }
              </select>
            </label>

            <label>
              Dedicación
              <select [ngModel]="filtroDedicacionId()" (ngModelChange)="filtroDedicacionId.set($event); ejecutarConsulta()">
                <option value="">Todas las dedicaciones</option>
                @for (ded of dedicaciones(); track ded.id) {
                  <option [value]="ded.id">{{ ded.nombre }} ({{ ded.horasSemanales }}h)</option>
                }
              </select>
            </label>

            <label>
              Carrera
              <select [ngModel]="filtroCarreraId()" (ngModelChange)="filtroCarreraId.set($event); ejecutarConsulta()">
                <option value="">Todas las carreras</option>
                @for (car of carreras(); track car.id) {
                  <option [value]="car.id">{{ car.nombre }}</option>
                }
              </select>
            </label>

            <label>
              Modalidad Curricular
              <select [ngModel]="filtroModalidad()" (ngModelChange)="filtroModalidad.set($event); ejecutarConsulta()">
                <option value="">Clases y Solo Finales</option>
                <option value="DESARROLLO_CLASES">Solo Desarrollo de Clases</option>
                <option value="EVALUACION_FINALES">Solo Exámenes Finales</option>
              </select>
            </label>
          </div>

          @if (cargando()) {
            <p class="muted">Calculando reporte...</p>
          } @else if (reporte(); as rep) {
            <div class="kpi-grid">
              <div class="kpi-card">
                <span class="kpi-label">Docentes únicos</span>
                <strong class="kpi-val">{{ rep.totalDocentesUnicos }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Designaciones vigentes</span>
                <strong class="kpi-val">{{ rep.totalDesignacionesActivas }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Hs Dedicación Totales</span>
                <strong class="kpi-val">{{ rep.totalHorasDedicacion }} hs</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Cobertura Asignaturas</span>
                <strong class="kpi-val">{{ rep.asignacionesClases }} Clases · {{ rep.asignacionesSoloFinales }} Finales</strong>
              </div>
              <div class="kpi-card" [class.kpi-card--warn]="rep.cantidadConAlertaHoras > 0">
                <span class="kpi-label">Alertas hs sin distribuir</span>
                <strong class="kpi-val">{{ rep.cantidadConAlertaHoras }}</strong>
              </div>
            </div>

            <div class="act-strip">
              <span><strong>6 Actividades:</strong></span>
              <span>Clases: <strong>{{ rep.totalHorasClases }}h</strong></span>
              <span>Investigación: <strong>{{ rep.totalHorasInvestigacion }}h</strong></span>
              <span>Extensión: <strong>{{ rep.totalHorasExtension }}h</strong></span>
              <span>Gestión: <strong>{{ rep.totalHorasGestion }}h</strong></span>
              <span>Dirección Tesis/TF: <strong>{{ rep.totalHorasDireccionTesis }}h</strong></span>
              <span>Otras: <strong>{{ rep.totalHorasOtras }}h</strong></span>
            </div>

            <div class="breakdowns">
              <div class="bd-box">
                <h4>Resumen por Cargo</h4>
                @for (r of rep.resumenPorCargo; track r.nombre) {
                  <div class="bd-row">
                    <span>{{ r.nombre }}</span>
                    <strong>{{ r.cantidadDesignaciones }} cargo(s) · {{ r.totalHorasDedicacion }} hs</strong>
                  </div>
                } @empty { <span class="muted">Sin datos</span> }
              </div>
              <div class="bd-box">
                <h4>Resumen por Dedicación</h4>
                @for (r of rep.resumenPorDedicacion; track r.nombre) {
                  <div class="bd-row">
                    <span>{{ r.nombre }}</span>
                    <strong>{{ r.cantidadDesignaciones }} cargo(s) · {{ r.totalHorasDedicacion }} hs</strong>
                  </div>
                } @empty { <span class="muted">Sin datos</span> }
              </div>
            </div>

            <div class="table-wrap">
              <table class="tabla">
                <thead>
                  <tr>
                    <th>Docente</th>
                    <th>Departamento / Período</th>
                    <th>Cargo · Dedicación</th>
                    <th>Distribución 6 Actividades</th>
                    <th>Asignaturas</th>
                  </tr>
                </thead>
                <tbody>
                  @for (f of rep.filas; track f.designacionId) {
                    <tr>
                      <td><strong>{{ f.docenteApellido }}, {{ f.docenteNombre }}</strong><div class="sub">DNI {{ f.docenteDni }}</div></td>
                      <td>{{ f.departamentoDenominacion }}<div class="sub">{{ f.periodoDenominacion }} · {{ f.estadoSolicitud }}</div></td>
                      <td>{{ f.cargoNombre }}<div class="sub">{{ f.dedicacionNombre }} ({{ f.horasDedicacion }}h) · {{ f.tipoDesignacionNombre }}</div></td>
                      <td>
                        <strong>{{ f.totalHorasDistribuidas }} / {{ f.horasDedicacion }}h</strong>
                        @if (f.tieneAlertaHorasSinDistribuir) {
                          <span class="badge warn">⚠ -{{ f.horasSinDistribuir }}h</span>
                        }
                        <div class="sub">
                          Cla {{ f.horasClases }} · Inv {{ f.horasInvestigacion }} · Ext {{ f.horasExtension }} · Ges {{ f.horasGestion }} · Tes {{ f.horasDireccionTesis }} · Otr {{ f.horasOtras }}
                        </div>
                      </td>
                      <td>
                        @for (a of f.asignaciones; track a.id) {
                          <div class="asig-line">
                            <span class="badge" [class.clases]="a.modalidadParticipacion === 'DESARROLLO_CLASES'" [class.finales]="a.modalidadParticipacion === 'EVALUACION_FINALES'">
                              {{ a.modalidadParticipacion === 'DESARROLLO_CLASES' ? 'Clases' : 'Finales' }}
                            </span>
                            {{ a.actividadNombre }} ({{ a.carreraSigla || a.carreraNombre }})
                          </div>
                        } @empty { <span class="sub">Sin asignaturas</span> }
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="empty">No se encontraron designaciones para los filtros aplicados.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        } @else {
          <!-- Sub-pestaña COMPARADOR ENTRE PERÍODOS -->
          <div class="filters-grid">
            <label>
              Período Base (A) *
              <select [ngModel]="compBaseId()" (ngModelChange)="compBaseId.set($event)">
                <option value="">Seleccione período base...</option>
                @for (p of periodos(); track p.id) {
                  <option [value]="p.id">{{ p.denominacion }} ({{ p.anio }})</option>
                }
              </select>
            </label>

            <label>
              Período Comparado (B) *
              <select [ngModel]="compTargetId()" (ngModelChange)="compTargetId.set($event)">
                <option value="">Seleccione período a comparar...</option>
                @for (p of periodos(); track p.id) {
                  <option [value]="p.id">{{ p.denominacion }} ({{ p.anio }})</option>
                }
              </select>
            </label>

            <label>
              Departamento Académico
              <select [ngModel]="filtroDeptoId()" (ngModelChange)="filtroDeptoId.set($event)" [disabled]="esSoloDirectorDepto()">
                @if (!esSoloDirectorDepto()) {
                  <option value="">Todos los departamentos</option>
                }
                @for (d of departamentos(); track d.id) {
                  <option [value]="d.id">{{ d.denominacion }} ({{ d.codigo }})</option>
                }
              </select>
            </label>

            <div class="comp-btn-wrap">
              <button type="button" class="btn-pri" [disabled]="cargando() || !compBaseId() || !compTargetId()" (click)="ejecutarComparacion()">
                Comparar Períodos
              </button>
            </div>
          </div>

          @if (comparacion(); as comp) {
            <div class="kpi-grid">
              <div class="kpi-card">
                <span class="kpi-label">Docentes ({{ comp.periodoBaseAnio }} → {{ comp.periodoComparadoAnio }})</span>
                <strong class="kpi-val">{{ comp.docentesBase }} → {{ comp.docentesComparado }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Horas Dedicación</span>
                <strong class="kpi-val">
                  {{ comp.horasDedicacionBase }}h → {{ comp.horasDedicacionComparado }}h
                  ({{ comp.deltaHorasDedicacion >= 0 ? '+' : '' }}{{ comp.deltaHorasDedicacion }}h)
                </strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Variaciones de Plantel</span>
                <strong class="kpi-val">
                  +{{ comp.cantidadAltas }} Altas · −{{ comp.cantidadBajas }} Bajas · {{ comp.cantidadModificados }} Mod.
                </strong>
              </div>
            </div>

            <div class="table-wrap">
              <table class="tabla">
                <thead>
                  <tr>
                    <th>Docente</th>
                    <th>Estado</th>
                    <th>{{ comp.periodoBaseDenominacion }} ({{ comp.periodoBaseAnio }})</th>
                    <th>{{ comp.periodoComparadoDenominacion }} ({{ comp.periodoComparadoAnio }})</th>
                    <th>Delta Horas</th>
                  </tr>
                </thead>
                <tbody>
                  @for (d of comp.detallesDocentes; track d.docenteId) {
                    <tr>
                      <td><strong>{{ d.docenteApellido }}, {{ d.docenteNombre }}</strong><div class="sub">DNI {{ d.docenteDni }} · {{ d.departamentoDenominacion }}</div></td>
                      <td><span class="badge" [class]="'comp-' + d.estadoComparacion.toLowerCase()">{{ d.estadoComparacion }}</span></td>
                      <td>{{ d.resumenBase }} <div class="sub">{{ d.horasBase }} hs</div></td>
                      <td>{{ d.resumenComparado }} <div class="sub">{{ d.horasComparado }} hs</div></td>
                      <td><strong>{{ d.deltaHoras > 0 ? '+' : '' }}{{ d.deltaHoras }} hs</strong></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="empty">Sin designaciones registradas en los períodos seleccionados.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .acad-wrap { max-width: 1280px; margin: 0 auto; padding: 24px 24px 48px; }
    .panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px 22px; }
    .alert { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-radius: 6px; margin-bottom: 14px; font-size: 13px; }
    .alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .alert button { background: none; border: none; cursor: pointer; font-weight: 700; color: inherit; }
    .inner-tabs { display: flex; gap: 24px; border-bottom: 1px solid #e5e7eb; margin-bottom: 18px; }
    .itab { background: none; border: none; padding: 8px 0 10px; font-size: 14px; font-weight: 500; color: #5a4a53; cursor: pointer; border-bottom: 3px solid transparent; margin-bottom: -1px; }
    .itab:hover { color: #1f1a1d; }
    .itab.on { color: #6a4d5a; font-weight: 600; border-bottom-color: #e5b115; }
    .filters-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 18px; align-items: end; }
    .filters-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #5a4a53; }
    .filters-grid select { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; background: #fff; color: #1f1a1d; }
    .comp-btn-wrap { display: flex; align-items: flex-end; }
    .btn-pri { background: #6a4d5a; color: #fff; border: none; border-radius: 6px; padding: 9px 16px; font-weight: 600; font-size: 13px; cursor: pointer; }
    .btn-pri:hover:not(:disabled) { background: #563c49; }
    .btn-pri:disabled { opacity: .55; cursor: not-allowed; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 16px; }
    .kpi-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
    .kpi-card--warn { border-top: 3px solid #e5b115; }
    .kpi-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; color: #5a4a53; }
    .kpi-val { font-size: 20px; font-weight: 700; color: #1f1a1d; }
    .act-strip { display: flex; flex-wrap: wrap; gap: 16px; background: #f5f5f6; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px 14px; font-size: 13px; color: #1f1a1d; margin-bottom: 16px; }
    .breakdowns { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 16px; }
    .bd-box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; background: #fff; }
    .bd-box h4 { margin: 0 0 10px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em; color: #5a4a53; }
    .bd-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; border-bottom: 1px solid #f3f4f6; color: #1f1a1d; }
    .table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 6px; }
    .tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tabla th { text-align: left; padding: 10px 12px; background: #f5f5f6; border-bottom: 1px solid #e5e7eb; color: #5a4a53; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.02em; }
    .tabla td { padding: 11px 12px; border-bottom: 1px solid #e5e7eb; vertical-align: top; color: #1f1a1d; }
    .tabla tbody tr:last-child td { border-bottom: none; }
    .sub { font-size: 12px; color: #5a4a53; margin-top: 2px; }
    .asig-line { font-size: 12px; margin-bottom: 4px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; border: 1px solid transparent; }
    .badge.warn { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }
    .badge.clases { background: #f5f0f2; color: #6a4d5a; border-color: #d9ccd2; }
    .badge.finales { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }
    .badge.comp-alta { background: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .badge.comp-baja { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
    .badge.comp-modificado { background: #fdf8e7; color: #854d0e; border-color: #e5b115; }
    .badge.comp-sin_cambios { background: #f5f5f6; color: #5a4a53; border-color: #d1d5db; }
    .muted, .empty { color: #5a4a53; text-align: center; padding: 20px; font-size: 13px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaReportesDesignacionComponent implements OnInit {
  readonly embedded = input<boolean>(false);

  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly solicitudService = inject(SolicitudDesignacionService);
  private readonly estructuraService = inject(EstructuraService);

  private readonly session = toSignal(this.auth.currentSession$, { initialValue: this.auth.currentSession });

  readonly tab = signal<TabReporte>('CONSULTA');
  readonly periodos = signal<PeriodoAcademico[]>([]);
  readonly departamentos = signal<DepartamentoAcademico[]>([]);
  readonly cargos = signal<CargoDocente[]>([]);
  readonly dedicaciones = signal<DedicacionDocente[]>([]);
  readonly carreras = signal<CarreraResponse[]>([]);

  readonly filtroPeriodoId = signal('');
  readonly filtroDeptoId = signal('');
  readonly filtroCargoId = signal('');
  readonly filtroDedicacionId = signal('');
  readonly filtroCarreraId = signal('');
  readonly filtroModalidad = signal<ModalidadParticipacionDocente | ''>('');

  readonly compBaseId = signal('');
  readonly compTargetId = signal('');

  readonly reporte = signal<ReporteDesignacionConsulta | null>(null);
  readonly comparacion = signal<ComparacionPeriodosDesignacion | null>(null);
  readonly cargando = signal(false);
  readonly errorMessage = signal<string | null>(null);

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

  ngOnInit(): void {
    const userDepto = this.session()?.user?.departamentoAcademicoId ?? '';
    if (this.esSoloDirectorDepto() && userDepto) {
      this.filtroDeptoId.set(userDepto);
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
          const actual = cat.periodos.find((p) => p.esActual);
          if (actual) {
            this.filtroPeriodoId.set(actual.id);
            this.compTargetId.set(actual.id);
          }
          if (cat.periodos.length >= 2) {
            this.compBaseId.set(cat.periodos[1].id);
          }
          this.ejecutarConsulta();
        },
        error: () => this.errorMessage.set('No se pudieron cargar los catálogos para los reportes.'),
      });

    this.estructuraService
      .listarCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.carreras.set(list) });
  }

  ejecutarConsulta(): void {
    this.cargando.set(true);
    this.errorMessage.set(null);
    this.solicitudService
      .consultarReporte({
        periodoId: this.filtroPeriodoId() || null,
        departamentoId: this.filtroDeptoId() || null,
        cargoId: this.filtroCargoId() || null,
        dedicacionId: this.filtroDedicacionId() || null,
        carreraId: this.filtroCarreraId() || null,
        modalidad: this.filtroModalidad() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rep) => {
          this.reporte.set(rep);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.errorMessage.set(err?.error?.error ?? 'Error al generar el reporte.');
        },
      });
  }

  ejecutarComparacion(): void {
    if (!this.compBaseId() || !this.compTargetId()) return;
    this.cargando.set(true);
    this.errorMessage.set(null);
    this.solicitudService
      .compararPeriodos(this.compBaseId(), this.compTargetId(), this.filtroDeptoId() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (comp) => {
          this.comparacion.set(comp);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.errorMessage.set(err?.error?.error ?? 'No se pudo comparar los períodos seleccionados.');
        },
      });
  }
}
