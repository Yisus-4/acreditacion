import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import { DepartamentoAcademico } from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import { HistorialDocenteDesignacion } from '../../../core/designacion/solicitud-designacion.models';
import { SolicitudDesignacionService } from '../../../core/designacion/solicitud-designacion.service';
import { EstructuraService, CarreraResponse } from '../../../core/estructura/estructura.service';
import {
  CuerpoAcademicoMaestro,
  DatosCentralesService,
} from '../../../core/services/datos-centrales.service';
import { SubnavInstitucionComponent } from '../../institucion/subnav-institucion/subnav-institucion.component';

@Component({
  selector: 'app-academica-cuerpo-academico',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, SubnavInstitucionComponent],
  template: `
    <div class="acad-wrap" [class.acad-wrap--embedded]="embedded()">
      @if (!embedded()) {
        <app-subnav-institucion seccionActual="Cuerpo Académico Troncal"></app-subnav-institucion>
      }

      @if (errorMessage()) {
        <div class="alert error alert-floating"><span>{{ errorMessage() }}</span><button type="button" (click)="errorMessage.set(null)">✕</button></div>
      }
      @if (successMessage()) {
        <div class="alert success alert-floating"><span>{{ successMessage() }}</span><button type="button" (click)="successMessage.set(null)">✕</button></div>
      }

      @if (canAccessDesignaciones()) {
        <div class="info-banner">
          <span>
            <strong>Fuente única de designaciones:</strong> Los múltiples cargos (tope 50 hs/sem), la distribución en 6 actividades y las asignaturas diferenciando <em>Clases</em> vs. <em>Solo exámenes finales</em> se gestionan en <strong>Solicitudes de Designación</strong>.
          </span>
          <a routerLink="/designaciones" class="btn-sec">Ir a Solicitudes de Designación →</a>
        </div>
      }

      <section class="panel">
        <div class="bar">
          <div class="filters">
            <select
              [ngModel]="departamentoFiltroId()"
              [disabled]="esDirectorDeptoRestringido()"
              (ngModelChange)="departamentoFiltroId.set($event); cargarDocentes()"
              aria-label="Filtrar por Departamento Académico"
            >
              @if (!esDirectorDeptoRestringido()) {
                <option value="">Todos los Departamentos</option>
              }
              @for (dep of departamentos(); track dep.id) {
                <option [value]="dep.id">{{ dep.denominacion }} ({{ dep.codigo }})</option>
              }
            </select>

            <select [ngModel]="carreraId()" (ngModelChange)="carreraId.set($event); cargarDocentes()">
              <option value="">Todas las Carreras (Padrón Troncal)</option>
              @for (c of carreras(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
            </select>

            <input
              type="text"
              [ngModel]="busqueda()"
              (ngModelChange)="busqueda.set($event)"
              (keyup.enter)="cargarDocentes()"
              placeholder="Buscar DNI, Legajo, Mapuche o Apellido..."
            />

            <label class="chk-inline">
              <input
                type="checkbox"
                [ngModel]="incluirInactivos()"
                (ngModelChange)="incluirInactivos.set($event); cargarDocentes()"
              />
              <span>Inactivos</span>
            </label>

            <button type="button" class="btn-sec" (click)="cargarDocentes()">Filtrar</button>
          </div>
          @if (canEdit()) {
            <button type="button" class="btn-pri" (click)="abrirModalDocente()">+ Registrar Docente</button>
          }
        </div>

        <table class="tabla">
          <thead>
            <tr>
              <th>Documento / Legajo</th>
              <th>Apellido y Nombre</th>
              <th>Departamento Académico</th>
              <th>Títulos</th>
              <th>Estado</th>
              <th>Designaciones e Historial</th>
              @if (canEdit()) { <th>Acciones</th> }
            </tr>
          </thead>
          <tbody>
            @for (d of docentes(); track d.id) {
              <tr [class.row-inactiva]="d.activo === false">
                <td>
                  <div><strong>{{ d.tipoDocumento || 'DNI' }} {{ d.dni }}</strong></div>
                  <div class="sub-tags">
                    @if (d.legajo) {
                      <span class="tag-chip">Leg.: {{ d.legajo }}</span>
                    }
                    @if (d.nroDesignacionMapuche) {
                      <span class="tag-chip mapuche">Mapuche: {{ d.nroDesignacionMapuche }}</span>
                    }
                  </div>
                </td>
                <td>
                  <strong>{{ d.apellido }}, {{ d.nombre }}</strong>
                  @if (d.emailInstitucional) {
                    <div class="sub">{{ d.emailInstitucional }}</div>
                  }
                </td>
                <td>
                  <span
                    class="badge"
                    [class.warn]="d.departamentoAcademicoCodigo === 'SIN_ASIGNAR'"
                    [class.neutral]="d.departamentoAcademicoCodigo !== 'SIN_ASIGNAR'"
                  >
                    {{ d.departamentoAcademicoNombre || 'Sin asignar' }}
                  </span>
                </td>
                <td>
                  <div>{{ d.tituloGrado || '—' }}</div>
                  @if (d.maximoTituloPosgrado) {
                    <div class="sub">{{ d.maximoTituloPosgrado }}</div>
                  }
                </td>
                <td>
                  <span class="badge" [class.vigente]="d.activo !== false" [class.no-vigente]="d.activo === false">
                    {{ d.activo !== false ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
                <td>
                  @if (canAccessDesignaciones()) {
                    <button type="button" class="btn-link" (click)="abrirHistorialDocente(d)">
                      Ver historial
                    </button>
                  } @else {
                    <span class="sub">—</span>
                  }
                </td>
                @if (canEdit()) {
                  <td class="acciones">
                    <button type="button" class="btn-sec" (click)="abrirModalDocente(d)">Editar</button>
                  </td>
                }
              </tr>
            } @empty {
              <tr><td [attr.colspan]="canEdit() ? 7 : 6" class="empty">Sin docentes registrados para los filtros seleccionados.</td></tr>
            }
          </tbody>
        </table>
      </section>

      @if (modalDocente()) {
        <div class="modal-bg">
          <div class="modal-box modal-lg">
            <h3>{{ docenteEditando() ? 'Editar Ficha de Docente' : 'Registrar Docente en Padrón Institucional' }}</h3>
            <form [formGroup]="docenteForm" (ngSubmit)="guardarDocente()">
              <label>Departamento Académico de pertenencia *
                <select formControlName="departamentoAcademicoId">
                  <option value="">Seleccione Departamento Académico...</option>
                  @for (dep of departamentos(); track dep.id) {
                    <option [value]="dep.id">{{ dep.denominacion }} ({{ dep.codigo }})</option>
                  }
                </select>
              </label>

              <div class="grid3">
                <label>Tipo Documento *
                  <select formControlName="tipoDocumento">
                    <option value="DNI">DNI</option>
                    <option value="PASAPORTE">Pasaporte</option>
                    <option value="LE">Libreta de Enrolamiento</option>
                    <option value="LC">Libreta Cívica</option>
                  </select>
                </label>
                <label>N° Documento *<input type="text" formControlName="dni" /></label>
                <label>CUIL / CUIT<input type="text" formControlName="cuit" placeholder="20-XXXXXXXX-X" /></label>
              </div>

              <div class="grid2">
                <label>Legajo Institucional (opcional, único)
                  <input type="text" formControlName="legajo" placeholder="Ej: LEG-1042" />
                </label>
                <label>N° Designación / Cargo SIU-Mapuche
                  <input type="text" formControlName="nroDesignacionMapuche" placeholder="Referencia manual Mapuche" />
                </label>
              </div>

              <div class="grid2">
                <label>Apellido *<input type="text" formControlName="apellido" /></label>
                <label>Nombre *<input type="text" formControlName="nombre" /></label>
              </div>

              <div class="grid2">
                <label>Email Institucional<input type="email" formControlName="emailInstitucional" /></label>
                <label>Teléfono<input type="text" formControlName="telefono" /></label>
              </div>

              <div class="grid2">
                <label>Título de Grado<input type="text" formControlName="tituloGrado" /></label>
                <label>Máximo Título de Posgrado<input type="text" formControlName="maximoTituloPosgrado" /></label>
              </div>

              <label class="chk-inline" style="margin-top: 4px;">
                <input type="checkbox" formControlName="activo" />
                <span>Docente activo en el padrón institucional</span>
              </label>

              <div class="m-actions">
                <button type="button" class="btn-sec" (click)="modalDocente.set(false)">Cancelar</button>
                <button type="submit" class="btn-pri" [disabled]="docenteForm.invalid">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (docenteHistorial(); as docHist) {
        <div class="modal-bg" (click)="docenteHistorial.set(null)">
          <div class="modal-box modal-lg" (click)="$event.stopPropagation()">
            <h3>Designaciones e Historial por Período — {{ docHist.apellido }}, {{ docHist.nombre }}</h3>
            <p class="sub" style="margin-bottom: 12px;">
              Vista de solo lectura sincronizada con <strong>Solicitudes de Designación y Asignación Docente</strong>.
            </p>

            @if (cargandoHistorial()) {
              <p class="empty">Cargando historial de designaciones...</p>
            } @else if (historialItems().length === 0) {
              <div class="empty">
                <p>Este docente aún no tiene designaciones registradas en solicitudes por período.</p>
              </div>
            } @else {
              <div class="hist-list">
                @for (h of historialItems(); track h.designacionId) {
                  <article class="hist-card" [class.hist-card--excluido]="h.estadoItem === 'EXCLUIDO'">
                    <div class="hist-card__top">
                      <div>
                        <strong>{{ h.periodoDenominacion }} ({{ h.periodoAnio }})</strong>
                        <span class="sub"> · {{ h.departamentoDenominacion }}</span>
                      </div>
                      <div class="sub-tags">
                        <span class="tag-chip">{{ h.tipoSolicitud }}</span>
                        <span class="tag-chip">{{ h.estadoSolicitud }}</span>
                        <span class="tag-chip">{{ h.estadoItem }}</span>
                      </div>
                    </div>

                    <div class="hist-card__cargo">
                      <strong>{{ h.cargoNombre }}</strong> · {{ h.dedicacionNombre }} ({{ h.horasDedicacion }} hs/sem) · {{ h.tipoDesignacionNombre }}
                      @if (h.nroDesignacionMapuche) { · Mapuche: <code>{{ h.nroDesignacionMapuche }}</code> }
                    </div>

                    <div class="hist-card__dist">
                      <span><strong>6 Actividades:</strong> {{ h.totalHorasDistribuidas }} / {{ h.horasDedicacion }} hs</span>
                      <span>Clases {{ h.horasClases }}h</span>
                      <span>Inv {{ h.horasInvestigacion }}h</span>
                      <span>Ext {{ h.horasExtension }}h</span>
                      <span>Gest {{ h.horasGestion }}h</span>
                      <span>Tesis {{ h.horasDireccionTesis }}h</span>
                      <span>Otras {{ h.horasOtras }}h</span>
                      @if (h.tieneAlertaHorasSinDistribuir) {
                        <span class="badge warn">⚠ Faltan {{ h.horasSinDistribuir }} hs</span>
                      }
                    </div>

                    @if (h.asignaciones.length > 0) {
                      <ul class="asig-list" style="margin-top: 8px; margin-bottom: 0;">
                        @for (a of h.asignaciones; track a.id) {
                          <li>
                            <span>
                              <span class="tag-chip" [class.mapuche]="a.modalidadParticipacion === 'DESARROLLO_CLASES'">
                                {{ a.modalidadParticipacion === 'DESARROLLO_CLASES' ? 'Clases' : 'Solo Finales' }}
                              </span>
                              <strong> {{ a.actividadNombre }}</strong>
                              ({{ a.carreraSigla || a.carreraNombre }} · {{ a.planEstudioNombre }})
                              @if (a.horasAsignadas !== null && a.horasAsignadas !== undefined) { — {{ a.horasAsignadas }}h/sem }
                            </span>
                          </li>
                        }
                      </ul>
                    } @else {
                      <div class="sub" style="margin-top: 6px;">Sin asignaturas asignadas en esta designación.</div>
                    }
                  </article>
                }
              </div>
            }

            <div class="m-actions">
              <a routerLink="/designaciones" class="btn-pri" style="text-decoration: none;" (click)="docenteHistorial.set(null)">
                Gestionar en Solicitudes de Designación →
              </a>
              <button type="button" class="btn-sec" (click)="docenteHistorial.set(null)">Cerrar</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .acad-wrap { max-width: 1240px; margin: 0 auto; padding: 24px; }
    .acad-wrap--embedded { max-width: none; margin: 0; padding: 0; }
    .acad-wrap--embedded .panel { overflow-x: auto; }
    .info-banner { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; background: #f8f5f7; border: 1px solid #e5d8df; color: #3f2b35; border-radius: 8px; padding: 12px 16px; margin-bottom: 14px; font-size: 13px; }
    .info-banner a { text-decoration: none; white-space: nowrap; }
    .hist-list { display: flex; flex-direction: column; gap: 12px; }
    .hist-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 14px; background: #fafafa; }
    .hist-card--excluido { opacity: 0.6; }
    .hist-card__top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
    .hist-card__cargo { font-size: 13px; color: #1f1a1d; margin-bottom: 6px; }
    .hist-card__dist { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 12px; color: #4b5563; }
    .panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; }
    .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .filters select, .filters input[type="text"] { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; }
    .tabla { width: 100%; border-collapse: collapse; font-size: 14px; }
    .tabla th, .tabla td { padding: 9px 10px; border-bottom: 1px solid #f3f4f6; text-align: left; vertical-align: middle; }
    .row-inactiva { opacity: 0.68; }
    .sub { font-size: 12px; color: #6b7280; margin-top: 2px; }
    .sub-tags { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 3px; }
    .tag-chip { font-size: 11px; background: #f3f4f6; color: #374151; padding: 1px 6px; border-radius: 4px; }
    .tag-chip.mapuche { background: #eff6ff; color: #1d4ed8; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .badge.vigente { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .badge.no-vigente { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .badge.warn { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
    .badge.neutral { background: #f3f4f6; color: #374151; border: 1px solid #d1d5db; }
    .acciones { display: flex; gap: 6px; }
    .btn-pri { background: #6b2442; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-sec { background: #f3f4f6; color: #1f2937; border: 1px solid #d1d5db; padding: 6px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn-link { background: none; border: none; color: #6b2442; text-decoration: underline; cursor: pointer; font-weight: 600; padding: 0; }
    .btn-danger-xs { background: #fee2e2; color: #991b1b; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; }
    .empty { text-align: center; padding: 24px; color: #6b7280; }
    .alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 8px; margin-bottom: 12px; font-size: 14px; }
    .alert-floating { position: fixed; top: 18px; right: 24px; z-index: 1200; max-width: 540px; box-shadow: 0 10px 25px rgba(0,0,0,0.18); margin-bottom: 0; }
    .alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .alert.success { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; }
    .alert button { background: none; border: none; cursor: pointer; font-weight: 700; color: inherit; }
    .modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .modal-box { background: #fff; border-radius: 10px; padding: 20px; width: 100%; max-width: 640px; max-height: 90vh; overflow-y: auto; }
    .modal-box.modal-lg { max-width: 760px; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; margin-bottom: 10px; }
    label.chk-inline { flex-direction: row; align-items: center; gap: 6px; margin-bottom: 0; cursor: pointer; font-weight: 500; }
    input[type="text"], input[type="email"], input[type="number"], select { padding: 8px; border: 1px solid #d1d5db; border-radius: 6px; font-weight: 400; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .asig-list { list-style: none; padding: 0; margin: 0 0 14px; display: flex; flex-direction: column; gap: 6px; }
    .asig-list li { display: flex; justify-content: space-between; align-items: center; padding: 8px; background: #f9fafb; border-radius: 6px; font-size: 13px; }
    .asig-form { border-top: 1px solid #e5e7eb; padding-top: 12px; margin-top: 12px; }
    .m-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicaCuerpoAcademicoComponent implements OnInit {
  private readonly datos = inject(DatosCentralesService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly solicitudDesignacionService = inject(SolicitudDesignacionService);
  private readonly estructura = inject(EstructuraService);
  private readonly auth = inject(Auth);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly embedded = input<boolean>(false);

  readonly carreras = signal<CarreraResponse[]>([]);
  readonly departamentos = signal<DepartamentoAcademico[]>([]);

  readonly docentes = signal<CuerpoAcademicoMaestro[]>([]);
  readonly departamentoFiltroId = signal('');
  readonly carreraId = signal('');
  readonly busqueda = signal('');
  readonly incluirInactivos = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly modalDocente = signal(false);
  readonly docenteEditando = signal<CuerpoAcademicoMaestro | null>(null);
  readonly docenteHistorial = signal<CuerpoAcademicoMaestro | null>(null);
  readonly historialItems = signal<HistorialDocenteDesignacion[]>([]);
  readonly cargandoHistorial = signal(false);

  readonly canEdit = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')
  );

  readonly canAccessDesignaciones = computed(() =>
    this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_DEPARTAMENTO',
      'CONSULTA_INSTITUCIONAL',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA'
    )
  );

  readonly esDirectorDeptoRestringido = computed(() => {
    const roles = this.auth.currentSession?.user?.roleCodes ?? [];
    const esInstitucional = roles.some((r) =>
      ['AEA', 'SECRETARIA_ACADEMICA', 'CONSULTA_INSTITUCIONAL', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA'].includes(r)
    );
    return !esInstitucional && roles.includes('DIRECTOR_DEPARTAMENTO');
  });

  readonly docenteForm = this.fb.group({
    departamentoAcademicoId: ['', Validators.required],
    tipoDocumento: ['DNI', Validators.required],
    dni: ['', Validators.required],
    cuit: [''],
    legajo: [''],
    nroDesignacionMapuche: [''],
    apellido: ['', Validators.required],
    nombre: ['', Validators.required],
    emailInstitucional: [''],
    telefono: [''],
    tituloGrado: [''],
    maximoTituloPosgrado: [''],
    activo: [true],
  });

  ngOnInit(): void {
    const userDepto = this.auth.currentSession?.user?.departamentoAcademicoId;
    if (this.esDirectorDeptoRestringido() && userDepto) {
      this.departamentoFiltroId.set(userDepto);
    }

    this.parametrosService
      .obtenerCatalogos(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cat) => {
        this.departamentos.set(cat.departamentos);
      });

    this.estructura
      .listarCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cs) => this.carreras.set(cs));

    this.cargarDocentes();
  }

  cargarDocentes(): void {
    this.datos
      .getCuerpoAcademico(
        this.carreraId() || undefined,
        this.busqueda() || undefined,
        this.departamentoFiltroId() || undefined,
        this.incluirInactivos()
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ds) => this.docentes.set(ds),
        error: (err) => this.errorMessage.set(err.error?.error || err.error?.message || 'No se pudo cargar el padrón docente.'),
      });
  }

  abrirModalDocente(d?: CuerpoAcademicoMaestro): void {
    this.docenteEditando.set(d || null);
    const userDepto = this.auth.currentSession?.user?.departamentoAcademicoId || '';
    const defaultDepto =
      d?.departamentoAcademicoId ||
      (this.esDirectorDeptoRestringido() ? userDepto : this.departamentoFiltroId()) ||
      this.departamentos().find((dep) => dep.codigo !== 'SIN_ASIGNAR')?.id ||
      this.departamentos()[0]?.id ||
      '';

    this.docenteForm.reset({
      departamentoAcademicoId: defaultDepto,
      tipoDocumento: d?.tipoDocumento || 'DNI',
      dni: d?.dni || '',
      cuit: d?.cuit || '',
      legajo: d?.legajo || '',
      nroDesignacionMapuche: d?.nroDesignacionMapuche || '',
      apellido: d?.apellido || '',
      nombre: d?.nombre || '',
      emailInstitucional: d?.emailInstitucional || '',
      telefono: d?.telefono || '',
      tituloGrado: d?.tituloGrado || '',
      maximoTituloPosgrado: d?.maximoTituloPosgrado || '',
      activo: d ? d.activo !== false : true,
    });

    if (this.esDirectorDeptoRestringido()) {
      this.docenteForm.controls.departamentoAcademicoId.disable();
    } else {
      this.docenteForm.controls.departamentoAcademicoId.enable();
    }

    this.modalDocente.set(true);
  }

  guardarDocente(): void {
    if (this.docenteForm.invalid) return;
    const v = this.docenteForm.getRawValue();
    const req = {
      departamentoAcademicoId: v.departamentoAcademicoId || null,
      tipoDocumento: v.tipoDocumento || 'DNI',
      dni: v.dni!,
      cuit: v.cuit || undefined,
      legajo: v.legajo ?? '',
      nroDesignacionMapuche: v.nroDesignacionMapuche ?? '',
      apellido: v.apellido!,
      nombre: v.nombre!,
      emailInstitucional: v.emailInstitucional || undefined,
      telefono: v.telefono || undefined,
      tituloGrado: v.tituloGrado || undefined,
      maximoTituloPosgrado: v.maximoTituloPosgrado || undefined,
      activo: v.activo !== false,
    };
    const edit = this.docenteEditando();
    const obs = edit
      ? this.datos.actualizarCuerpoAcademico(edit.id, req)
      : this.datos.crearCuerpoAcademico(req);

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.modalDocente.set(false);
        this.successMessage.set('Ficha docente guardada correctamente.');
        this.cargarDocentes();
      },
      error: (err) => this.errorMessage.set('Error al guardar docente: ' + (err.error?.error || err.error?.message || err.message)),
    });
  }

  abrirHistorialDocente(d: CuerpoAcademicoMaestro): void {
    this.docenteHistorial.set(d);
    this.historialItems.set([]);
    this.cargandoHistorial.set(true);
    this.solicitudDesignacionService
      .obtenerHistorialDocente(d.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.historialItems.set(items);
          this.cargandoHistorial.set(false);
        },
        error: (err) => {
          this.cargandoHistorial.set(false);
          this.errorMessage.set(err?.error?.error || 'No se pudo cargar el historial de designaciones del docente.');
        },
      });
  }
}
