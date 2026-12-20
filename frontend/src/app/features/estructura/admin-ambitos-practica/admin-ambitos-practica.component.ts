import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { AmbitoPracticaService } from '../../../core/ambitos-practica/ambito-practica.service';
import {
  AmbitoPractica,
  TipoCategoriaAmbito,
} from '../../../core/ambitos-practica/ambito-practica.models';
import { AutoevaluacionService, Inmueble } from '../../../core/autoevaluacion/autoevaluacion.service';
import { ConvenioService } from '../../../core/convenios/convenio.service';
import { ConvenioInstitucional } from '../../../core/convenios/convenio.models';
import { PlanEstudioService } from '../../../core/planes-estudio/plan-estudio.service';
import { DatosCentralesService } from '../../../core/services/datos-centrales.service';
import { SubnavInstitucionComponent } from '../../institucion/subnav-institucion/subnav-institucion.component';

export type SeccionAmbitoPractica = 'TEORICO_PRACTICA' | 'UNIDADES_DEMOSTRATIVAS' | 'CAM';

interface AsignaturaOpcion {
  id: string;
  label: string;
  sublabel: string;
}

@Component({
  selector: 'app-admin-ambitos-practica',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SubnavInstitucionComponent],
  template: `
    <div class="vista-gestion-layout" [class.vista-gestion-layout--embedded]="embedded()">
      @if (!embedded()) {
        <app-subnav-institucion seccionActual="Ámbitos de Práctica"></app-subnav-institucion>
      }

      <header class="seccion-header">
        <div>
          <h2 class="seccion-title">{{ tituloSeccion() }}</h2>
          <p class="seccion-subtitle">{{ descripcionSeccion() }}</p>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="alert-banner error" role="alert">
          <span>{{ errorMessage() }}</span>
          <button type="button" (click)="errorMessage.set(null)" aria-label="Cerrar error">✕</button>
        </div>
      }
      @if (successMessage()) {
        <div class="alert-banner success" role="status">
          <span>{{ successMessage() }}</span>
          <button type="button" (click)="successMessage.set(null)" aria-label="Cerrar aviso">✕</button>
        </div>
      }

      @if (mostrarTabsConvenio()) {
        <div class="tabs-row">
          <button type="button" [class.on]="subTab() === 'ambitos'" (click)="subTab.set('ambitos')">
            {{ forcedSeccion() === 'TEORICO_PRACTICA' ? 'Ámbitos teórico-prácticos (RG-006 / FT-008)' : 'Ámbitos de Práctica (RG-006)' }}
          </button>
          <button type="button" [class.on]="subTab() === 'convenios'" (click)="subTab.set('convenios')">
            Convenios Institucionales (RG-007)
          </button>
        </div>
      }

      @if (subTab() === 'ambitos' || !mostrarTabsConvenio()) {
        <div class="toolbar">
          <input
            type="search"
            aria-label="Buscar ámbito"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            (keyup.enter)="cargarAmbitos()"
            placeholder="Buscar ámbito por denominación, tipo o descripción..."
          />
          <button type="button" class="btn-sec" (click)="cargarAmbitos()">Buscar</button>
          <button type="button" class="btn-pri" (click)="abrirModalAmbito()">+ Nuevo ámbito maestro</button>
        </div>

        <div class="tabla-wrap">
          <table class="tabla">
            <thead>
              <tr>
                <th>Denominación</th>
                <th>Categoría</th>
                @if (forcedSeccion() === 'UNIDADES_DEMOSTRATIVAS') {
                  <th>Especies / Cultivos</th>
                  <th>N° Animales</th>
                  <th>Superficie (m²)</th>
                } @else if (forcedSeccion() === 'CAM') {
                  <th>Tipo Establecimiento</th>
                  <th>Localidad / Provincia</th>
                  <th>Dependencia / Sector</th>
                } @else {
                  <th>Tipo / Inmueble / Convenio</th>
                  <th>Sup. (m²) / Cap.</th>
                  <th>Disponibilidad</th>
                }
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (a of ambitosFiltrados(); track a.id) {
                <tr>
                  <td>
                    <strong>{{ a.denominacion }}</strong>
                    @if (a.descripcion) {
                      <div class="subcell">{{ a.descripcion }}</div>
                    }
                  </td>
                  <td><span class="chip-cat">{{ etiquetaCategoria(a.tipoCategoria) }}</span></td>
                  @if (forcedSeccion() === 'UNIDADES_DEMOSTRATIVAS') {
                    <td>{{ a.especiesAnimalesCultivos || '—' }}</td>
                    <td>{{ a.numeroAnimales ?? '—' }}</td>
                    <td>{{ a.superficieM2 ?? '—' }}</td>
                  } @else if (forcedSeccion() === 'CAM') {
                    <td>{{ a.tipoEstablecimiento || '—' }}</td>
                    <td>
                      <div>{{ a.localidad || '—' }}</div>
                      @if (a.provincia) {
                        <div class="subcell">{{ a.provincia }}</div>
                      }
                    </td>
                    <td>{{ a.tipoDependencia || '—' }} {{ a.sector ? '· ' + a.sector : '' }}</td>
                  } @else {
                    <td>
                      <div>{{ a.tipoAmbito || '—' }}</div>
                      @if (a.inmuebleNombre) {
                        <div class="subcell">Inmueble: {{ a.inmuebleNombre }}</div>
                      }
                      @if (a.convenioNombre) {
                        <div class="subcell">Convenio: {{ a.convenioNombre }}</div>
                      }
                    </td>
                    <td>
                      <div>{{ a.superficieM2 ?? '—' }} m²</div>
                      @if (a.capacidadAlumnos !== null && a.capacidadAlumnos !== undefined) {
                        <div class="subcell">Cap.: {{ a.capacidadAlumnos }} est.</div>
                      }
                    </td>
                    <td>{{ a.disponibilidadHoraria || '—' }}</td>
                  }
                  <td>{{ a.activo !== false ? 'Activo' : 'Inactivo' }}</td>
                  <td class="acciones">
                    <button type="button" class="btn-sec" (click)="abrirModalAmbito(a)">Editar</button>
                    <button type="button" class="btn-danger" (click)="eliminarAmbito(a)">Eliminar</button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty">Sin ámbitos de práctica registrados en esta sección.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="toolbar">
          <input
            type="search"
            aria-label="Buscar convenio"
            [ngModel]="busquedaConv()"
            (ngModelChange)="busquedaConv.set($event)"
            (keyup.enter)="cargarConvenios()"
            placeholder="Buscar convenio por contraparte u objeto..."
          />
          <button type="button" class="btn-sec" (click)="cargarConvenios()">Buscar</button>
          <button type="button" class="btn-pri" (click)="abrirModalConvenio()">+ Nuevo Convenio</button>
        </div>
        <div class="tabla-wrap">
          <table class="tabla">
            <thead><tr><th>Contraparte</th><th>Tipo</th><th>Vigencia</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              @for (c of convenios(); track c.id) {
                <tr>
                  <td><strong>{{ c.contraparte }}</strong></td>
                  <td>{{ c.tipoConvenio || '—' }}</td>
                  <td>{{ c.fechaCelebracion || '—' }} {{ c.fechaCese ? '→ ' + c.fechaCese : '' }}</td>
                  <td>{{ c.vigente ? 'Vigente' : 'No vigente' }}</td>
                  <td class="acciones">
                    <button type="button" class="btn-sec" (click)="abrirModalConvenio(c)">Editar</button>
                    <button type="button" class="btn-danger" (click)="eliminarConvenio(c)">Eliminar</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty">Sin convenios registrados.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <dialog
        #ambitoDialog
        class="native-dialog"
        aria-labelledby="modal-ambito-title"
        (cancel)="cerrarModalAmbito()"
        (click)="onBackdropClick($event, 'ambito')"
      >
        <div class="dialog-inner">
          <div class="dialog-header">
            <h3 id="modal-ambito-title">
              {{ ambitoEditId() ? 'Editar ámbito de práctica' : 'Nuevo ámbito de práctica' }}
            </h3>
            <button type="button" class="btn-close-dialog" (click)="cerrarModalAmbito()" aria-label="Cerrar diálogo">✕</button>
          </div>

          <form [formGroup]="ambitoForm" (ngSubmit)="guardarAmbito()" novalidate>
            <div class="grid2">
              <label>
                Denominación *
                <input type="text" formControlName="denominacion" required maxlength="255" />
              </label>
              <label>
                Categoría *
                <select formControlName="tipoCategoria" required>
                  @for (cat of categoriasPermitidas(); track cat.value) {
                    <option [value]="cat.value">{{ cat.label }}</option>
                  }
                </select>
              </label>
            </div>

            @if (mostrarCamposFt008()) {
              <fieldset class="grupo-campos">
                <legend>Datos específicos (RG-006 / FT-008)</legend>
                <div class="grid2">
                  <label>
                    Tipo de ámbito
                    <input type="text" formControlName="tipoAmbito" placeholder="Ej. Laboratorio, Taller, Campo experimental" />
                  </label>
                  <label>
                    Disponibilidad horaria
                    <input type="text" formControlName="disponibilidadHoraria" placeholder="Ej. Lun a Vie 08:00 - 20:00" />
                  </label>
                </div>
                <div class="grid2">
                  <label>
                    Inmueble asociado
                    <select formControlName="inmuebleId">
                      <option value="">— Sin inmueble asociado —</option>
                      @for (inm of inmuebles(); track inm.id) {
                        <option [value]="inm.id">{{ inm.nombre }}</option>
                      }
                    </select>
                  </label>
                  <label>
                    Convenio institucional (RG-007)
                    <select formControlName="convenioId">
                      <option value="">— Sin convenio asociado —</option>
                      @for (c of convenios(); track c.id) {
                        <option [value]="c.id">{{ c.contraparte }}</option>
                      }
                    </select>
                  </label>
                </div>
                <div class="grid2">
                  <label>
                    Superficie (m²)
                    <input type="number" step="0.01" min="0" formControlName="superficieM2" />
                  </label>
                  <label>
                    Capacidad de alumnos
                    <input type="number" min="0" formControlName="capacidadAlumnos" />
                  </label>
                </div>
                <label>
                  Descripción
                  <textarea formControlName="descripcion" rows="2"></textarea>
                </label>
              </fieldset>
            }

            @if (mostrarCamposFt010()) {
              <fieldset class="grupo-campos">
                <legend>Datos específicos — Unidades Demostrativas (FT-010)</legend>
                <label>
                  Especies animales / Cultivos
                  <textarea formControlName="especiesAnimalesCultivos" rows="2"></textarea>
                </label>
                <div class="grid2">
                  <label>
                    Número de animales
                    <input type="number" min="0" formControlName="numeroAnimales" />
                  </label>
                  <label>
                    Superficie (m²)
                    <input type="number" step="0.01" min="0" formControlName="superficieM2" />
                  </label>
                </div>
                <label>
                  Actividades demostrativas
                  <textarea formControlName="actividadesDemostrativas" rows="2"></textarea>
                </label>
                <label>
                  Carreras que lo usan
                  <input type="text" formControlName="carrerasQueLoUsan" placeholder="Ej. Ingeniería Agronómica, Medicina Veterinaria" />
                </label>
              </fieldset>
            }

            @if (mostrarCamposFt011()) {
              <fieldset class="grupo-campos">
                <legend>Datos específicos — Centros de Atención Médica (FT-011)</legend>
                <div class="grid2">
                  <label>
                    Tipo de establecimiento
                    <input type="text" formControlName="tipoEstablecimiento" placeholder="Ej. Hospital, Clínica, Centro de Salud" />
                  </label>
                  <label>
                    Dirección
                    <input type="text" formControlName="direccion" />
                  </label>
                </div>
                <div class="grid3">
                  <label>
                    Localidad
                    <input type="text" formControlName="localidad" />
                  </label>
                  <label>
                    Departamento
                    <input type="text" formControlName="departamento" />
                  </label>
                  <label>
                    Provincia
                    <input type="text" formControlName="provincia" />
                  </label>
                </div>
                <div class="grid3">
                  <label>
                    Código postal
                    <input type="text" formControlName="codigoPostal" />
                  </label>
                  <label>
                    Tipo de dependencia
                    <input type="text" formControlName="tipoDependencia" placeholder="Ej. Provincial, Municipal" />
                  </label>
                  <label>
                    Sector
                    <input type="text" formControlName="sector" placeholder="Ej. Público, Privado" />
                  </label>
                </div>
                <label>
                  Actividad del alumno en CAM
                  <textarea formControlName="actividadAlumnoCam" rows="2"></textarea>
                </label>
              </fieldset>
            }

            <fieldset class="grupo-campos">
              <legend>Asignaturas / Actividades Curriculares que usan este ámbito</legend>
              <input
                type="search"
                class="filtro-asignaturas"
                aria-label="Filtrar asignaturas"
                placeholder="Filtrar por código, nombre, plan o carrera..."
                [ngModel]="filtroAsignaturas()"
                [ngModelOptions]="{ standalone: true }"
                (ngModelChange)="filtroAsignaturas.set($event)"
              />
              <div class="multi-select-box">
                @for (asig of asignaturasFiltradas(); track asig.id) {
                  <label class="chk-item">
                    <input
                      type="checkbox"
                      [checked]="asignaturasSeleccionadas().includes(asig.id)"
                      (change)="toggleAsignatura(asig.id, $any($event.target).checked)"
                    />
                    <span>
                      <strong>{{ asig.label }}</strong>
                      @if (asig.sublabel) {
                        <small>{{ asig.sublabel }}</small>
                      }
                    </span>
                  </label>
                } @empty {
                  <div class="empty-inline">
                    No hay asignaturas maestras cargadas para vincular.
                  </div>
                }
              </div>
              <div class="selected-count">
                {{ asignaturasSeleccionadas().length }}
                {{ asignaturasSeleccionadas().length === 1 ? 'asignatura seleccionada' : 'asignaturas seleccionadas' }}
              </div>
            </fieldset>

            @if (formError()) {
              <div class="alert-banner error" role="alert">{{ formError() }}</div>
            }

            <div class="dialog-actions">
              <button type="button" class="btn-sec" (click)="cerrarModalAmbito()">Cancelar</button>
              <button type="submit" class="btn-pri" [disabled]="ambitoForm.invalid || saving()">
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      <dialog
        #convenioDialog
        class="native-dialog"
        aria-labelledby="modal-convenio-title"
        (cancel)="cerrarModalConvenio()"
        (click)="onBackdropClick($event, 'convenio')"
      >
        <div class="dialog-inner">
          <div class="dialog-header">
            <h3 id="modal-convenio-title">
              {{ convenioEditId() ? 'Editar Convenio' : 'Nuevo Convenio Institucional' }}
            </h3>
            <button type="button" class="btn-close-dialog" (click)="cerrarModalConvenio()" aria-label="Cerrar diálogo">✕</button>
          </div>
          <form [formGroup]="convenioForm" (ngSubmit)="guardarConvenio()" novalidate>
            <div class="grid2">
              <label>Expediente *<input type="text" formControlName="expediente" required placeholder="EXP-001/2026" /></label>
              <label>Contraparte *<input type="text" formControlName="contraparte" required /></label>
            </div>
            <div class="grid2">
              <label>Tipo de Convenio<input type="text" formControlName="tipoConvenio" placeholder="ESPECIFICO" /></label>
              <label>Fecha Celebración<input type="date" formControlName="fechaCelebracion" /></label>
            </div>
            <label>Objeto<input type="text" formControlName="objeto" /></label>
            <label class="chk"><input type="checkbox" formControlName="vigente" /> Convenio vigente</label>
            <div class="dialog-actions">
              <button type="button" class="btn-sec" (click)="cerrarModalConvenio()">Cancelar</button>
              <button type="submit" class="btn-pri" [disabled]="convenioForm.invalid">Guardar</button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  `,
  styles: [`
    .vista-gestion-layout { max-width: 1200px; margin: 0 auto; padding: 24px; }
    .vista-gestion-layout--embedded { max-width: none; margin: 0; padding: 0; }
    .seccion-header { margin-bottom: 14px; }
    .seccion-title { margin: 0; font-size: 20px; color: #1f2937; }
    .seccion-subtitle { margin: 4px 0 0; font-size: 13.5px; color: #6b7280; }
    .tabs-row { display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
    .tabs-row button { padding: 8px 14px; border: 1px solid #d1d5db; background: #fff; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .tabs-row button.on { background: #6b2442; color: #fff; border-color: #6b2442; }
    .toolbar { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
    .toolbar input { flex: 1 1 260px; padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 6px; }
    .tabla-wrap { overflow-x: auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; }
    .tabla { width: 100%; border-collapse: collapse; min-width: 820px; }
    .tabla th, .tabla td { padding: 10px 12px; border-bottom: 1px solid #f3f4f6; text-align: left; font-size: 13.5px; vertical-align: top; }
    .tabla th { background: #f9fafb; font-weight: 600; color: #374151; }
    .subcell { font-size: 12px; color: #6b7280; margin-top: 2px; }
    .chip-cat { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; background: #f3e8ee; color: #6b2442; }
    .acciones { display: flex; gap: 6px; white-space: nowrap; }
    .btn-pri { background: #6b2442; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-pri:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-sec { background: #f3f4f6; color: #1f2937; border: 1px solid #d1d5db; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
    .btn-danger { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 6px 10px; border-radius: 6px; cursor: pointer; }
    .empty { text-align: center; padding: 24px; color: #6b7280; }
    .alert-banner { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 6px; margin-bottom: 12px; font-size: 13.5px; }
    .alert-banner button { background: transparent; border: none; cursor: pointer; color: inherit; font-size: 15px; }
    .alert-banner.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .alert-banner.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .native-dialog { border: none; border-radius: 10px; padding: 0; width: min(760px, 94vw); max-height: 90vh; box-shadow: 0 20px 35px rgba(0, 0, 0, 0.25); }
    .native-dialog:modal { overscroll-behavior: contain; }
    .native-dialog::backdrop { background: rgba(17, 24, 39, 0.5); overflow: hidden; overscroll-behavior: contain; }
    .dialog-inner { padding: 20px; max-height: 90vh; overflow-y: auto; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .dialog-header h3 { margin: 0; font-size: 18px; color: #1f2937; }
    .btn-close-dialog { background: transparent; border: none; cursor: pointer; font-size: 18px; color: #4b5563; }
    .grupo-campos { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 14px; margin: 12px 0; }
    .grupo-campos legend { font-size: 12.5px; font-weight: 700; color: #6b2442; padding: 0 6px; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 10px; }
    label.chk { flex-direction: row; align-items: center; gap: 8px; }
    input, select, textarea { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-weight: 400; font-size: 13.5px; font-family: inherit; }
    input:user-invalid, select:user-invalid, textarea:user-invalid { border-color: #dc2626; background: #fef2f2; }
    .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
    .filtro-asignaturas { width: 100%; margin-bottom: 8px; }
    .multi-select-box { max-height: 190px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; background: #f9fafb; display: flex; flex-direction: column; gap: 4px; }
    .chk-item { flex-direction: row; align-items: flex-start; gap: 8px; margin-bottom: 0; padding: 4px 6px; border-radius: 4px; font-weight: 400; cursor: pointer; }
    .chk-item:hover { background: #eef2ff; }
    .chk-item span { display: flex; flex-direction: column; gap: 1px; font-size: 13px; }
    .chk-item small { color: #6b7280; font-size: 11.5px; }
    .empty-inline { font-size: 12.5px; color: #6b7280; padding: 10px; text-align: center; }
    .selected-count { font-size: 12px; color: #6b7280; margin-top: 6px; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAmbitosPracticaComponent implements OnInit {
  private readonly ambitoService = inject(AmbitoPracticaService);
  private readonly convenioService = inject(ConvenioService);
  private readonly autoevalService = inject(AutoevaluacionService);
  private readonly planEstudioService = inject(PlanEstudioService);
  private readonly datosCentralesService = inject(DatosCentralesService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly embedded = input<boolean>(false);
  readonly forcedSeccion = input<SeccionAmbitoPractica | null>(null);

  private readonly ambitoDialog = viewChild<ElementRef<HTMLDialogElement>>('ambitoDialog');
  private readonly convenioDialog = viewChild<ElementRef<HTMLDialogElement>>('convenioDialog');

  readonly subTab = signal<'ambitos' | 'convenios'>('ambitos');
  readonly busqueda = signal('');
  readonly busquedaConv = signal('');
  readonly ambitos = signal<AmbitoPractica[]>([]);
  readonly convenios = signal<ConvenioInstitucional[]>([]);
  readonly inmuebles = signal<Inmueble[]>([]);
  readonly asignaturasDisponibles = signal<AsignaturaOpcion[]>([]);
  readonly asignaturasSeleccionadas = signal<string[]>([]);
  readonly filtroAsignaturas = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly ambitoEditId = signal<string | null>(null);
  readonly convenioEditId = signal<string | null>(null);
  readonly categoriaSeleccionada = signal<TipoCategoriaAmbito>('INTERNO');

  readonly mostrarTabsConvenio = computed(() => {
    const s = this.forcedSeccion();
    return s === null || s === 'TEORICO_PRACTICA';
  });

  readonly tituloSeccion = computed(() => {
    switch (this.forcedSeccion()) {
      case 'TEORICO_PRACTICA':
        return 'Ámbitos de formación teórico-práctica (RG-006 y FT-008)';
      case 'UNIDADES_DEMOSTRATIVAS':
        return 'Unidades demostrativas (FT-010)';
      case 'CAM':
        return 'Centros de atención médica (FT-011)';
      default:
        return 'Ámbitos de Práctica y Convenios';
    }
  });

  readonly descripcionSeccion = computed(() => {
    switch (this.forcedSeccion()) {
      case 'TEORICO_PRACTICA':
        return 'Gestión de ámbitos internos y externos, convenios institucionales (RG-007) y asignaturas vinculadas.';
      case 'UNIDADES_DEMOSTRATIVAS':
        return 'Gestión de unidades demostrativas con especies/cultivos, actividades demostrativas y asignaturas vinculadas.';
      case 'CAM':
        return 'Gestión de centros de atención médica, dependencia, sector, actividades del alumno y asignaturas vinculadas.';
      default:
        return 'Padrón maestro institucional de ámbitos de práctica y convenios.';
    }
  });

  readonly categoriasPermitidas = computed<ReadonlyArray<{ value: TipoCategoriaAmbito; label: string }>>(() => {
    switch (this.forcedSeccion()) {
      case 'TEORICO_PRACTICA':
        return [
          { value: 'INTERNO', label: 'Interno' },
          { value: 'EXTERNO', label: 'Externo' },
        ];
      case 'UNIDADES_DEMOSTRATIVAS':
        return [{ value: 'UNIDAD_DEMOSTRATIVA', label: 'Unidad Demostrativa' }];
      case 'CAM':
        return [{ value: 'CAM', label: 'Centro de Atención Médica (CAM)' }];
      default:
        return [
          { value: 'INTERNO', label: 'Interno' },
          { value: 'EXTERNO', label: 'Externo' },
          { value: 'UNIDAD_DEMOSTRATIVA', label: 'Unidad Demostrativa' },
          { value: 'CAM', label: 'Centro de Atención Médica (CAM)' },
        ];
    }
  });

  readonly ambitosFiltrados = computed(() => {
    const seccion = this.forcedSeccion();
    const list = this.ambitos();
    if (seccion === 'TEORICO_PRACTICA') {
      return list.filter((a) => a.tipoCategoria === 'INTERNO' || a.tipoCategoria === 'EXTERNO');
    }
    if (seccion === 'UNIDADES_DEMOSTRATIVAS') {
      return list.filter((a) => a.tipoCategoria === 'UNIDAD_DEMOSTRATIVA');
    }
    if (seccion === 'CAM') {
      return list.filter((a) => a.tipoCategoria === 'CAM');
    }
    return list;
  });

  readonly asignaturasFiltradas = computed(() => {
    const q = this.filtroAsignaturas().trim().toLowerCase();
    const list = this.asignaturasDisponibles();
    if (!q) return list;
    return list.filter(
      (a) => a.label.toLowerCase().includes(q) || a.sublabel.toLowerCase().includes(q)
    );
  });

  readonly ambitoForm = this.fb.group({
    denominacion: ['', [Validators.required, Validators.maxLength(255)]],
    tipoCategoria: ['INTERNO' as TipoCategoriaAmbito, Validators.required],
    tipoAmbito: [''],
    inmuebleId: [''],
    convenioId: [''],
    superficieM2: [null as number | null, Validators.min(0)],
    capacidadAlumnos: [null as number | null, Validators.min(0)],
    disponibilidadHoraria: [''],
    descripcion: [''],
    // FT-010
    especiesAnimalesCultivos: [''],
    numeroAnimales: [null as number | null, Validators.min(0)],
    actividadesDemostrativas: [''],
    carrerasQueLoUsan: [''],
    // FT-011
    tipoEstablecimiento: [''],
    direccion: [''],
    localidad: [''],
    provincia: [''],
    departamento: [''],
    codigoPostal: [''],
    tipoDependencia: [''],
    sector: [''],
    actividadAlumnoCam: [''],
  });

  readonly convenioForm = this.fb.group({
    expediente: ['', Validators.required],
    contraparte: ['', Validators.required],
    tipoConvenio: ['ESPECIFICO'],
    fechaCelebracion: [new Date().toISOString().slice(0, 10)],
    objeto: [''],
    vigente: [true],
  });

  readonly mostrarCamposFt008 = computed(() => {
    const s = this.forcedSeccion();
    if (s === 'TEORICO_PRACTICA') return true;
    if (s === 'UNIDADES_DEMOSTRATIVAS' || s === 'CAM') return false;
    const cat = this.categoriaSeleccionada();
    return cat === 'INTERNO' || cat === 'EXTERNO';
  });

  readonly mostrarCamposFt010 = computed(() => {
    const s = this.forcedSeccion();
    if (s === 'UNIDADES_DEMOSTRATIVAS') return true;
    if (s === 'TEORICO_PRACTICA' || s === 'CAM') return false;
    return this.categoriaSeleccionada() === 'UNIDAD_DEMOSTRATIVA';
  });

  readonly mostrarCamposFt011 = computed(() => {
    const s = this.forcedSeccion();
    if (s === 'CAM') return true;
    if (s === 'TEORICO_PRACTICA' || s === 'UNIDADES_DEMOSTRATIVAS') return false;
    return this.categoriaSeleccionada() === 'CAM';
  });

  constructor() {
    this.ambitoForm.get('tipoCategoria')?.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cat) => {
        if (cat) this.categoriaSeleccionada.set(cat);
      });
    effect(() => {
      const seccion = this.forcedSeccion();
      if (seccion && seccion !== 'TEORICO_PRACTICA') {
        this.subTab.set('ambitos');
      }
      this.cargarAmbitos();
    });
  }

  ngOnInit(): void {
    this.cargarConvenios();
    this.cargarInmuebles();
    this.cargarAsignaturasMaestras();
  }

  etiquetaCategoria(cat: string): string {
    switch (cat) {
      case 'INTERNO': return 'Interno';
      case 'EXTERNO': return 'Externo';
      case 'UNIDAD_DEMOSTRATIVA': return 'Unidad Demostrativa';
      case 'CAM': return 'CAM';
      default: return cat;
    }
  }

  cargarAmbitos(): void {
    const seccion = this.forcedSeccion();
    const categoriaParam: TipoCategoriaAmbito | undefined =
      seccion === 'UNIDADES_DEMOSTRATIVAS'
        ? 'UNIDAD_DEMOSTRATIVA'
        : seccion === 'CAM'
          ? 'CAM'
          : undefined;
    this.ambitoService
      .listarAmbitos(categoriaParam, this.busqueda() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.ambitos.set(list),
        error: (err) =>
          this.errorMessage.set('Error al cargar ámbitos: ' + (err.error?.error || err.error?.message || err.message)),
      });
  }

  cargarConvenios(): void {
    this.convenioService
      .listarConvenios(undefined, this.busquedaConv() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.convenios.set(list),
        error: (err) =>
          this.errorMessage.set('Error al cargar convenios: ' + (err.error?.error || err.error?.message || err.message)),
      });
  }

  private cargarInmuebles(): void {
    this.autoevalService
      .listarInmueblesMaestros()
      .pipe(takeUntilDestroyed(this.destroyRef), catchError(() => of([])))
      .subscribe((list) => this.inmuebles.set(list));
  }

  private cargarAsignaturasMaestras(): void {
    this.datosCentralesService
      .getPlanesEstudio()
      .pipe(takeUntilDestroyed(this.destroyRef), catchError(() => of([])))
      .subscribe((planes) => {
        const planesConId = planes.filter(
          (p) => !!p.id && p.esMaestro !== false && p.activo !== false
        );
        if (planesConId.length === 0) {
          this.asignaturasDisponibles.set([]);
          return;
        }
        const requests = planesConId.map((p) =>
          this.planEstudioService.listarAsignaturas(p.id!).pipe(
            catchError(() => of([]))
          )
        );
        forkJoin(requests)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((listas) => {
            const seen = new Set<string>();
            const opciones: AsignaturaOpcion[] = [];
            listas.forEach((asigs, idx) => {
              const plan = planesConId[idx];
              const sublabel = [plan.carreraNombre, plan.nombrePlan].filter(Boolean).join(' — ');
              for (const a of asigs) {
                if (!a.id || seen.has(a.id)) continue;
                seen.add(a.id);
                const label = a.codigo ? `${a.nombre} [${a.codigo}]` : a.nombre;
                opciones.push({ id: a.id, label, sublabel });
              }
            });
            opciones.sort((x, y) => x.label.localeCompare(y.label, 'es'));
            this.asignaturasDisponibles.set(opciones);
          });
      });
  }

  toggleAsignatura(id: string, checked: boolean): void {
    const current = this.asignaturasSeleccionadas();
    if (checked && !current.includes(id)) {
      this.asignaturasSeleccionadas.set([...current, id]);
    } else if (!checked) {
      this.asignaturasSeleccionadas.set(current.filter((x) => x !== id));
    }
  }

  abrirModalAmbito(a?: AmbitoPractica): void {
    this.formError.set(null);
    this.filtroAsignaturas.set('');
    this.ambitoEditId.set(a?.id ?? null);
    const defaultCat = this.categoriasPermitidas()[0]?.value ?? 'INTERNO';
    const catInicial = a?.tipoCategoria ?? defaultCat;
    this.categoriaSeleccionada.set(catInicial);
    this.ambitoForm.reset({
      denominacion: a?.denominacion ?? '',
      tipoCategoria: catInicial,
      tipoAmbito: a?.tipoAmbito ?? '',
      inmuebleId: a?.inmuebleId ?? '',
      convenioId: a?.convenioId ?? '',
      superficieM2: a?.superficieM2 ?? null,
      capacidadAlumnos: a?.capacidadAlumnos ?? null,
      disponibilidadHoraria: a?.disponibilidadHoraria ?? '',
      descripcion: a?.descripcion ?? '',
      especiesAnimalesCultivos: a?.especiesAnimalesCultivos ?? '',
      numeroAnimales: a?.numeroAnimales ?? null,
      actividadesDemostrativas: a?.actividadesDemostrativas ?? '',
      carrerasQueLoUsan: a?.carrerasQueLoUsan ?? '',
      tipoEstablecimiento: a?.tipoEstablecimiento ?? '',
      direccion: a?.direccion ?? '',
      localidad: a?.localidad ?? '',
      provincia: a?.provincia ?? '',
      departamento: a?.departamento ?? '',
      codigoPostal: a?.codigoPostal ?? '',
      tipoDependencia: a?.tipoDependencia ?? '',
      sector: a?.sector ?? '',
      actividadAlumnoCam: a?.actividadAlumnoCam ?? '',
    });

    if (a?.id) {
      this.asignaturasSeleccionadas.set([]);
      this.ambitoService
        .listarActividadesMaestras(a.id)
        .pipe(takeUntilDestroyed(this.destroyRef), catchError(() => of([])))
        .subscribe((vinculos) => {
          this.asignaturasSeleccionadas.set(vinculos.map((v) => v.actividadCurricularId));
        });
    } else {
      this.asignaturasSeleccionadas.set([]);
    }

    const dialog = this.ambitoDialog()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  cerrarModalAmbito(): void {
    const dialog = this.ambitoDialog()?.nativeElement;
    if (dialog && dialog.open) {
      dialog.close();
    }
    this.ambitoEditId.set(null);
    this.formError.set(null);
  }

  onBackdropClick(event: MouseEvent, tipo: 'ambito' | 'convenio'): void {
    const dialog = tipo === 'ambito'
      ? this.ambitoDialog()?.nativeElement
      : this.convenioDialog()?.nativeElement;
    if (dialog && event.target === dialog) {
      if (tipo === 'ambito') this.cerrarModalAmbito();
      else this.cerrarModalConvenio();
    }
  }

  guardarAmbito(): void {
    if (this.ambitoForm.invalid) {
      this.ambitoForm.markAllAsTouched();
      return;
    }
    const v = this.ambitoForm.getRawValue();
    const dto: AmbitoPractica = {
      denominacion: (v.denominacion ?? '').trim(),
      tipoCategoria: (v.tipoCategoria ?? 'INTERNO') as TipoCategoriaAmbito,
      tipoAmbito: v.tipoAmbito || undefined,
      inmuebleId: v.inmuebleId || undefined,
      convenioId: v.convenioId || undefined,
      superficieM2: v.superficieM2 !== null && v.superficieM2 !== undefined ? Number(v.superficieM2) : undefined,
      capacidadAlumnos:
        v.capacidadAlumnos !== null && v.capacidadAlumnos !== undefined ? Number(v.capacidadAlumnos) : undefined,
      disponibilidadHoraria: v.disponibilidadHoraria || undefined,
      descripcion: v.descripcion || undefined,
      especiesAnimalesCultivos: v.especiesAnimalesCultivos || undefined,
      numeroAnimales:
        v.numeroAnimales !== null && v.numeroAnimales !== undefined ? Number(v.numeroAnimales) : undefined,
      actividadesDemostrativas: v.actividadesDemostrativas || undefined,
      carrerasQueLoUsan: v.carrerasQueLoUsan || undefined,
      tipoEstablecimiento: v.tipoEstablecimiento || undefined,
      direccion: v.direccion || undefined,
      localidad: v.localidad || undefined,
      provincia: v.provincia || undefined,
      departamento: v.departamento || undefined,
      codigoPostal: v.codigoPostal || undefined,
      tipoDependencia: v.tipoDependencia || undefined,
      sector: v.sector || undefined,
      actividadAlumnoCam: v.actividadAlumnoCam || undefined,
      activo: true,
    };

    const id = this.ambitoEditId();
    const actividadIds = this.asignaturasSeleccionadas();
    this.saving.set(true);
    this.formError.set(null);

    const obs = id ? this.ambitoService.actualizarAmbito(id, dto) : this.ambitoService.crearAmbito(dto);
    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (guardado) => {
        const ambitoId = guardado.id ?? id;
        if (!ambitoId) {
          this.finalizarGuardadoAmbito();
          return;
        }
        this.ambitoService
          .guardarActividadesMaestras(ambitoId, actividadIds)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => this.finalizarGuardadoAmbito(),
            error: (err) => {
              this.saving.set(false);
              this.formError.set(
                'El ámbito se guardó, pero hubo un error al vincular asignaturas: ' +
                  (err.error?.error || err.error?.message || err.message)
              );
              this.cargarAmbitos();
            },
          });
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set('Error al guardar ámbito: ' + (err.error?.error || err.error?.message || err.message));
      },
    });
  }

  private finalizarGuardadoAmbito(): void {
    this.saving.set(false);
    this.cerrarModalAmbito();
    this.successMessage.set('Ámbito de práctica y asignaturas vinculadas guardados.');
    this.cargarAmbitos();
  }

  eliminarAmbito(a: AmbitoPractica): void {
    if (!a.id || !confirm(`¿Eliminar el ámbito "${a.denominacion}"?`)) return;
    this.ambitoService
      .eliminarAmbito(a.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Ámbito eliminado.');
          this.cargarAmbitos();
        },
        error: (err) =>
          this.errorMessage.set('Error al eliminar ámbito: ' + (err.error?.error || err.error?.message || err.message)),
      });
  }

  abrirModalConvenio(c?: ConvenioInstitucional): void {
    this.convenioEditId.set(c?.id || null);
    this.convenioForm.reset({
      expediente: c?.expediente || '',
      contraparte: c?.contraparte || '',
      tipoConvenio: c?.tipoConvenio || 'ESPECIFICO',
      fechaCelebracion: c?.fechaCelebracion || new Date().toISOString().slice(0, 10),
      objeto: c?.objeto || '',
      vigente: c?.vigente ?? true,
    });
    const dialog = this.convenioDialog()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  cerrarModalConvenio(): void {
    const dialog = this.convenioDialog()?.nativeElement;
    if (dialog && dialog.open) {
      dialog.close();
    }
    this.convenioEditId.set(null);
  }

  guardarConvenio(): void {
    if (this.convenioForm.invalid) return;
    const v = this.convenioForm.value;
    const dto: ConvenioInstitucional = {
      expediente: v.expediente || 'S/N',
      contraparte: v.contraparte!,
      tipoConvenio: v.tipoConvenio || 'ESPECIFICO',
      fechaCelebracion: v.fechaCelebracion || new Date().toISOString().slice(0, 10),
      objeto: v.objeto || '',
      vigente: v.vigente ?? true,
    };
    const id = this.convenioEditId();
    const obs = id ? this.convenioService.actualizarConvenio(id, dto) : this.convenioService.crearConvenio(dto);
    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.cerrarModalConvenio();
        this.successMessage.set('Convenio guardado.');
        this.cargarConvenios();
      },
      error: (err) =>
        this.errorMessage.set('Error al guardar convenio: ' + (err.error?.error || err.error?.message || err.message)),
    });
  }

  eliminarConvenio(c: ConvenioInstitucional): void {
    if (!c.id || !confirm(`¿Eliminar el convenio con "${c.contraparte}"?`)) return;
    this.convenioService
      .eliminarConvenio(c.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Convenio eliminado.');
          this.cargarConvenios();
        },
        error: (err) =>
          this.errorMessage.set('Error al eliminar convenio: ' + (err.error?.error || err.error?.message || err.message)),
      });
  }
}
