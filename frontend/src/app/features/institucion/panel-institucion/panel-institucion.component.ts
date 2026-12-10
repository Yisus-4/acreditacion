import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Auth } from '../../../core/auth/auth';
import { CatalogosDocentes } from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import { EstructuraService, SedeLocalizacionResponse } from '../../../core/estructura/estructura.service';
import { InstitucionResponse, InstitucionService } from '../../../core/instituciones/institucion.service';
import { AcademicaCuerpoAcademicoComponent } from '../../academica/academica-cuerpo-academico/academica-cuerpo-academico.component';
import {
  AcademicaDepartamentosParametrosComponent,
  TabParametro,
} from '../../academica/academica-departamentos-parametros/academica-departamentos-parametros.component';
import { InfraestructuraComponent } from '../../autoevaluacion/infraestructura/infraestructura.component';
import { AdminAmbitosPracticaComponent } from '../../estructura/admin-ambitos-practica/admin-ambitos-practica.component';

type SeccionInstitucion =
  | 'DATOS_INSTITUCION'
  | 'CUERPO_ACADEMICO'
  | 'PARAM_DEPARTAMENTOS'
  | 'PARAM_CARGOS'
  | 'PARAM_DEDICACIONES'
  | 'PARAM_TIPOS'
  | 'PARAM_MECANISMOS'
  | 'PARAM_PERIODOS'
  | 'CUERPO_TRONCAL'
  | 'INFRAESTRUCTURA'
  | 'AMBITOS_PRACTICA';

@Component({
  selector: 'app-panel-institucion',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    AcademicaDepartamentosParametrosComponent,
    AcademicaCuerpoAcademicoComponent,
    InfraestructuraComponent,
    AdminAmbitosPracticaComponent,
  ],
  template: `
    <div class="inst-layout">
      <header class="inst-header">
        <div class="inst-header__inner">
          <div class="inst-header__left">
            <a class="back-link" routerLink="/dashboard">Volver a la Pantalla Principal</a>
            <h1 class="inst-header__title">Gestión de la Institución</h1>
            <p class="inst-header__subtitle">
              Sección Institución (referencia CONEAU Global): datos institucionales, cuerpo académico, infraestructura y ámbitos de práctica.
            </p>
          </div>
        </div>
      </header>

      <main class="inst-main">
        <!-- Navegación lateral estilo sección Institución de CONEAU Global -->
        <aside class="coneau-sidebar" aria-label="Secciones de Gestión de la Institución">
          <div class="sidebar-group">
            <div class="sidebar-group__title">1. Datos de la Institución</div>
            <button
              type="button"
              class="sidebar-item"
              [class.active]="seccionActiva() === 'DATOS_INSTITUCION'"
              (click)="seleccionarSeccion('DATOS_INSTITUCION')"
            >
              <span>Datos generales</span>
              <span class="mini-tag">Estructura</span>
            </button>
            <button
              type="button"
              class="sidebar-item"
              [class.active]="seccionActiva() === 'DATOS_INSTITUCION'"
              (click)="seleccionarSeccion('DATOS_INSTITUCION')"
            >
              <span>Información de la sede central</span>
              <span class="mini-tag">Estructura</span>
            </button>
          </div>

          @if (canAccessCuerpoAcademico()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">2. Cuerpo Académico</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'CUERPO_ACADEMICO'"
                (click)="seleccionarSeccion('CUERPO_ACADEMICO')"
              >
                <span>Resumen Cuerpo Académico</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_DEPARTAMENTOS'"
                (click)="seleccionarSeccion('PARAM_DEPARTAMENTOS')"
              >
                <span>Departamentos (Dptos.)</span>
                <span class="mini-tag">Estructura</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_CARGOS'"
                (click)="seleccionarSeccion('PARAM_CARGOS')"
              >
                <span>Cargos</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_DEDICACIONES'"
                (click)="seleccionarSeccion('PARAM_DEDICACIONES')"
              >
                <span>Dedicaciones</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_TIPOS'"
                (click)="seleccionarSeccion('PARAM_TIPOS')"
              >
                <span>Tipos de designaciones</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_MECANISMOS'"
                (click)="seleccionarSeccion('PARAM_MECANISMOS')"
              >
                <span>Mecanismos de evaluación</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_PERIODOS'"
                (click)="seleccionarSeccion('PARAM_PERIODOS')"
              >
                <span>Períodos académicos</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'CUERPO_TRONCAL'"
                (click)="seleccionarSeccion('CUERPO_TRONCAL')"
              >
                <span>Cuerpo académico troncal</span>
              </button>
              <a class="sidebar-item sidebar-item--external" routerLink="/designaciones">
                <span>Solicitudes de designación / asignaciones</span>
                <span class="ext-arrow" aria-hidden="true">↗</span>
              </a>
            </div>
          }

          @if (canAccessInfraestructura()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">3. Infraestructura</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'INFRAESTRUCTURA'"
                (click)="seleccionarSeccion('INFRAESTRUCTURA')"
              >
                <span>Inmuebles y espacios físicos (RG-005)</span>
              </button>
            </div>
          }

          @if (canAccessAmbitos()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">4. Ámbitos de Práctica</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'AMBITOS_PRACTICA'"
                (click)="seleccionarSeccion('AMBITOS_PRACTICA')"
              >
                <span>Ámbitos (RG-006) y Convenios (RG-007)</span>
              </button>
            </div>
          }
        </aside>

        <!-- Panel principal de contenido -->
        <div class="coneau-content">
          @if (tabParametroActivo(); as tabActivo) {
            <app-academica-departamentos-parametros
              [embedded]="true"
              [forcedTab]="tabActivo"
              (catalogosActualizados)="recargarCatalogos()"
            />
          } @else if (seccionActiva() === 'CUERPO_TRONCAL') {
            <app-academica-cuerpo-academico [embedded]="true" />
          } @else if (seccionActiva() === 'INFRAESTRUCTURA') {
            <app-infraestructura [embedded]="true" />
          } @else if (seccionActiva() === 'AMBITOS_PRACTICA') {
            <app-admin-ambitos-practica [embedded]="true" />
          } @else {
          <!-- 1. Datos de la Institución -->
          <section class="inst-card" [class.inst-card--highlight]="seccionActiva() === 'DATOS_INSTITUCION'">
            <div class="card-head">
              <div class="card-head__left">
                <h2 class="card-title">1. Datos de la Institución</h2>
                <span class="badge-estructura">Tomado de Estructura de la Institución</span>
              </div>
              @if (isAdmin()) {
                <a class="link-estructura" routerLink="/admin/instituciones">
                  Editar en Estructura &rarr;
                </a>
              }
            </div>

            @if (cargando()) {
              <p class="muted">Cargando información institucional...</p>
            } @else if (institucionPrincipal(); as inst) {
              <div class="two-col-grid">
                <div class="info-box">
                  <h3 class="info-box__title">Datos generales</h3>
                  <dl class="info-dl">
                    <div class="info-row">
                      <dt>Denominación:</dt>
                      <dd><strong>{{ inst.nombre }}</strong></dd>
                    </div>
                    <div class="info-row">
                      <dt>Sigla:</dt>
                      <dd>{{ inst.sigla || '—' }}</dd>
                    </div>
                    <div class="info-row">
                      <dt>Máxima autoridad:</dt>
                      <dd>{{ inst.maximaAutoridad?.nombreCompleto || 'Sin registrar' }}</dd>
                    </div>
                    <div class="info-row">
                      <dt>Administrador institucional:</dt>
                      <dd>{{ inst.administradorInstitucional?.nombreCompleto || 'Sin registrar' }}</dd>
                    </div>
                  </dl>
                </div>

                <div class="info-box">
                  <h3 class="info-box__title">Información de la sede central</h3>
                  <dl class="info-dl">
                    <div class="info-row">
                      <dt>Domicilio:</dt>
                      <dd>{{ inst.sedeCentral?.direccionCompleta || 'Sin sede central cargada' }}</dd>
                    </div>
                    <div class="info-row">
                      <dt>Código postal:</dt>
                      <dd>{{ inst.sedeCentral?.codigoPostal || '—' }}</dd>
                    </div>
                    <div class="info-row">
                      <dt>Sedes / localizaciones registradas:</dt>
                      <dd>{{ sedes().length }}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            } @else {
              <p class="muted">
                No se encontraron datos de la institución cargados en Estructura de la Institución.
              </p>
            }
          </section>

          <!-- 2. Cuerpo Académico -->
          @if (canAccessCuerpoAcademico()) {
            <section class="inst-card" [class.inst-card--highlight]="seccionActiva() === 'CUERPO_ACADEMICO'">
              <div class="card-head">
                <div class="card-head__left">
                  <h2 class="card-title">2. Cuerpo Académico</h2>
                </div>
              </div>

              <!-- Departamentos (tomado de Estructura) -->
              <div class="sub-block">
                <div class="sub-block__head">
                  <div class="sub-block__title-wrap">
                    <h3 class="sub-block__title">Departamentos Académicos (Dptos.)</h3>
                    <span class="badge-estructura">Tomado de Estructura</span>
                  </div>
                  @if (isAdmin()) {
                    <a class="link-estructura" routerLink="/admin/departamentos">
                      Administrar en Estructura &rarr;
                    </a>
                  }
                </div>
                @if (departamentos().length > 0) {
                  <div class="deptos-strip">
                    @for (d of departamentos(); track d.id) {
                      <div class="depto-pill">
                        <code>{{ d.codigo }}</code>
                        <span>{{ d.denominacion }}</span>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="muted">Sin departamentos académicos registrados.</p>
                }
              </div>

              <!-- Parámetros y catálogos -->
              <div class="sub-block">
                <h3 class="sub-block__title">Parámetros y Catálogos del Cuerpo Académico</h3>
                <div class="catalog-grid">
                  <button type="button" class="catalog-tile" (click)="seleccionarSeccion('PARAM_CARGOS')">
                    <div class="catalog-tile__top">
                      <strong>Cargos</strong>
                      <span class="count-chip">{{ catalogos()?.cargos?.length ?? 0 }}</span>
                    </div>
                    <span class="catalog-tile__desc">Titular, Asociado, Adjunto, JTP, Auxiliar</span>
                  </button>

                  <button type="button" class="catalog-tile" (click)="seleccionarSeccion('PARAM_DEDICACIONES')">
                    <div class="catalog-tile__top">
                      <strong>Dedicaciones</strong>
                      <span class="count-chip">{{ catalogos()?.dedicaciones?.length ?? 0 }}</span>
                    </div>
                    <span class="catalog-tile__desc">Exclusiva (40 hs), Parcial (20 hs), Simple (10 hs)</span>
                  </button>

                  <button type="button" class="catalog-tile" (click)="seleccionarSeccion('PARAM_TIPOS')">
                    <div class="catalog-tile__top">
                      <strong>Tipos de designaciones</strong>
                      <span class="count-chip">{{ catalogos()?.tiposDesignacion?.length ?? 0 }}</span>
                    </div>
                    <span class="catalog-tile__desc">Regular rentado, interino, ad honorem</span>
                  </button>

                  <button type="button" class="catalog-tile" (click)="seleccionarSeccion('PARAM_MECANISMOS')">
                    <div class="catalog-tile__top">
                      <strong>Mecanismos de evaluación</strong>
                      <span class="count-chip">{{ catalogos()?.mecanismosEvaluacion?.length ?? 0 }}</span>
                    </div>
                    <span class="catalog-tile__desc">Concurso público, evaluación periódica, reválida</span>
                  </button>

                  <button type="button" class="catalog-tile" (click)="seleccionarSeccion('PARAM_PERIODOS')">
                    <div class="catalog-tile__top">
                      <strong>Períodos académicos</strong>
                      <span class="count-chip">{{ catalogos()?.periodos?.length ?? 0 }}</span>
                    </div>
                    <span class="catalog-tile__desc">Ciclos lectivos vigentes e históricos</span>
                  </button>
                </div>
              </div>

              <!-- Operación docente -->
              <div class="sub-block">
                <h3 class="sub-block__title">Designaciones y Padrón Troncal</h3>
                <div class="two-col-grid">
                  <div class="action-box">
                    <h4 class="action-box__title">Solicitudes de designación / asignaciones</h4>
                    <p class="action-box__desc">
                      Gestión de solicitudes anuales y extraordinarias por período, distribución horaria en 6 actividades, asignaturas y reportes.
                    </p>
                    <a class="btn btn--primary" routerLink="/designaciones">
                      Administrar solicitudes y asignaciones
                    </a>
                  </div>

                  <div class="action-box">
                    <h4 class="action-box__title">Cuerpo académico troncal</h4>
                    <p class="action-box__desc">
                      Padrón institucional unificado de docentes por departamento académico (datos personales, legajo y referencia SIU-Mapuche).
                    </p>
                    <button type="button" class="btn btn--primary" (click)="seleccionarSeccion('CUERPO_TRONCAL')">
                      {{ canManageCuerpoAcademico() ? 'Administrar cuerpo académico troncal' : 'Consultar cuerpo académico troncal' }}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          }

          <!-- 3. Infraestructura y 4. Ámbitos de Práctica -->
          @if (canAccessInfraestructura() || canAccessAmbitos()) {
            <div class="two-col-grid">
              @if (canAccessInfraestructura()) {
                <section class="inst-card" [class.inst-card--highlight]="seccionActiva() === 'INFRAESTRUCTURA'">
                  <h2 class="card-title">3. Infraestructura</h2>
                  <p class="card-desc">
                    Padrón maestro de inmuebles, espacios físicos, subespacios, capacidades y su vinculación con actividades curriculares (RG-005).
                  </p>
                  <button type="button" class="btn btn--primary" (click)="seleccionarSeccion('INFRAESTRUCTURA')">
                    Administrar infraestructura
                  </button>
                </section>
              }

              @if (canAccessAmbitos()) {
                <section class="inst-card" [class.inst-card--highlight]="seccionActiva() === 'AMBITOS_PRACTICA'">
                  <h2 class="card-title">4. Ámbitos de Práctica</h2>
                  <p class="card-desc">
                    Padrón maestro de ámbitos de formación práctica internos, externos, unidades demostrativas, CAM (RG-006) y convenios institucionales (RG-007).
                  </p>
                  <button type="button" class="btn btn--primary" (click)="seleccionarSeccion('AMBITOS_PRACTICA')">
                    Administrar ámbitos de práctica
                  </button>
                </section>
              }
            </div>
          }
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    .inst-layout {
      min-height: calc(100dvh - 65px);
      background-color: var(--color-background, #e0e1e3);
      display: flex;
      flex-direction: column;
      font-family: var(--font-sans, 'Inter', sans-serif);
    }

    .inst-header {
      background-color: var(--color-surface, #ffffff);
      border-bottom: 1px solid var(--border-color, #e5e7eb);
      padding: 1.25rem 2rem;

      &__inner {
        max-width: 1200px;
        margin: 0 auto;
      }

      &__left {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      &__title {
        font-size: 1.375rem;
        font-weight: 700;
        color: var(--color-primary-dark, #6a4d5a);
        margin: 0;
      }

      &__subtitle {
        font-size: 0.875rem;
        color: var(--color-text-muted, #5a4a53);
        margin: 0;
      }
    }

    .back-link {
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--color-primary, #826170);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    .inst-main {
      max-width: 1320px;
      width: 100%;
      margin: 0 auto;
      padding: 1.75rem 1.5rem 2.5rem;
      display: grid;
      grid-template-columns: 270px minmax(0, 1fr);
      gap: 1.5rem;
      align-items: start;

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .coneau-sidebar {
      background: var(--color-surface, #ffffff);
      border: 1px solid var(--border-color, #e5e7eb);
      border-radius: var(--radius-md, 8px);
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      position: sticky;
      top: 84px;

      @media (max-width: 960px) {
        position: static;
      }
    }

    .sidebar-group {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;

      &__title {
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--color-text-muted, #5a4a53);
        padding: 0.25rem 0.5rem;
      }
    }

    .sidebar-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      width: 100%;
      text-align: left;
      padding: 0.45rem 0.625rem;
      border-radius: var(--radius-sm, 4px);
      border: none;
      background: transparent;
      color: var(--color-text, #1f1a1d);
      font-size: 0.84rem;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
      font-family: inherit;
      transition: background-color 0.15s ease;

      &:hover {
        background: var(--color-primary-50, #f5f0f2);
        color: var(--color-primary-dark, #6a4d5a);
      }

      &.active {
        background: var(--color-primary-50, #f5f0f2);
        color: var(--color-primary-dark, #6a4d5a);
        font-weight: 700;
        border-left: 3px solid var(--color-secondary, #e5b115);
      }
    }

    .ext-arrow {
      font-size: 0.78rem;
      color: var(--color-primary, #826170);
      font-weight: 700;
    }

    .mini-tag {
      font-size: 0.68rem;
      font-weight: 600;
      padding: 0.1rem 0.4rem;
      border-radius: 10px;
      background: var(--color-surface-alt, #f5f5f6);
      border: 1px solid var(--border-color, #e5e7eb);
      color: var(--color-text-muted, #5a4a53);
      white-space: nowrap;
    }

    .coneau-content {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      container-type: inline-size;
    }

    .inst-card {
      background: var(--color-surface, #ffffff);
      border: 1px solid var(--border-color, #e5e7eb);
      border-radius: var(--radius-md, 8px);
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.125rem;

      &--highlight {
        border-color: var(--color-primary, #826170);
      }
    }

    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--border-color, #e5e7eb);

      &__left {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
    }

    .card-title {
      font-size: 1.125rem;
      font-weight: 700;
      color: var(--color-text, #1f1a1d);
      margin: 0;
    }

    .card-desc {
      font-size: 0.9rem;
      color: var(--color-text-muted, #5a4a53);
      margin: 0;
      line-height: 1.45;
      flex: 1;
    }

    .badge-estructura {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.2rem 0.6rem;
      border-radius: 12px;
      background: var(--color-primary-50, #f5f0f2);
      border: 1px solid #d6c4cc;
      color: var(--color-primary-dark, #6a4d5a);
    }

    .link-estructura {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--color-primary-dark, #6a4d5a);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    .two-col-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;

      @media (max-width: 760px) {
        grid-template-columns: 1fr;
      }
    }

    .info-box,
    .action-box {
      background: var(--color-surface-alt, #f5f5f6);
      border: 1px solid var(--border-color, #e5e7eb);
      border-radius: var(--radius-sm, 4px);
      padding: 1rem 1.125rem;
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
    }

    .info-box__title,
    .action-box__title {
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--color-primary-dark, #6a4d5a);
      margin: 0;
    }

    .action-box__desc {
      font-size: 0.85rem;
      color: var(--color-text-muted, #5a4a53);
      margin: 0;
      line-height: 1.45;
      flex: 1;
    }

    .info-dl {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .info-row {
      display: flex;
      gap: 0.4rem;
      font-size: 0.86rem;
      flex-wrap: wrap;

      dt {
        color: var(--color-text-muted, #5a4a53);
        font-weight: 600;
      }

      dd {
        margin: 0;
        color: var(--color-text, #1f1a1d);
      }
    }

    .sub-block {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .sub-block__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .sub-block__title-wrap {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }

    .sub-block__title {
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--color-text, #1f1a1d);
      margin: 0;
    }

    .deptos-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .depto-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.45rem 0.75rem;
      background: var(--color-surface-alt, #f5f5f6);
      border: 1px solid var(--border-color, #e5e7eb);
      border-radius: var(--radius-sm, 4px);
      font-size: 0.84rem;
      color: var(--color-text, #1f1a1d);

      code {
        font-size: 0.75rem;
        font-weight: 700;
        color: var(--color-primary-dark, #6a4d5a);
      }
    }

    .catalog-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.75rem;
    }

    .catalog-tile {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      width: 100%;
      padding: 0.85rem 1rem;
      background: var(--color-surface, #ffffff);
      border: 1px solid var(--border-color, #e5e7eb);
      border-radius: var(--radius-sm, 4px);
      text-decoration: none;
      text-align: left;
      font-family: inherit;
      cursor: pointer;
      color: var(--color-text, #1f1a1d);
      transition: border-color 0.15s ease, background-color 0.15s ease;

      &:hover {
        border-color: var(--color-primary, #826170);
        background: var(--color-primary-50, #f5f0f2);
      }

      &__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        width: 100%;
        font-size: 0.9rem;
      }

      &__desc {
        font-size: 0.78rem;
        color: var(--color-text-muted, #5a4a53);
        line-height: 1.35;
      }
    }

    .count-chip {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.1rem 0.45rem;
      border-radius: 10px;
      background: var(--color-primary-50, #f5f0f2);
      color: var(--color-primary-dark, #6a4d5a);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      align-self: flex-start;
      padding: 0.5rem 1.125rem;
      font-size: 0.875rem;
      font-weight: 600;
      border-radius: var(--radius-sm, 4px);
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background-color 0.15s ease;

      &--primary {
        background-color: var(--color-primary, #826170);
        color: #ffffff;

        &:hover {
          background-color: var(--color-primary-dark, #6a4d5a);
        }
      }
    }

    .muted {
      font-size: 0.88rem;
      color: var(--color-text-muted, #5a4a53);
      margin: 0;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelInstitucionComponent implements OnInit {
  private readonly auth = inject(Auth);
  private readonly institucionService = inject(InstitucionService);
  private readonly estructuraService = inject(EstructuraService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly destroyRef = inject(DestroyRef);

  readonly seccionActiva = signal<SeccionInstitucion>('DATOS_INSTITUCION');
  readonly cargando = signal(true);
  readonly instituciones = signal<InstitucionResponse[]>([]);
  readonly sedes = signal<SedeLocalizacionResponse[]>([]);
  readonly catalogos = signal<CatalogosDocentes | null>(null);

  readonly tabParametroActivo = computed<TabParametro | null>(() => {
    switch (this.seccionActiva()) {
      case 'PARAM_DEPARTAMENTOS':
        return 'DEPARTAMENTOS';
      case 'PARAM_CARGOS':
        return 'CARGOS';
      case 'PARAM_DEDICACIONES':
        return 'DEDICACIONES';
      case 'PARAM_TIPOS':
        return 'TIPOS';
      case 'PARAM_MECANISMOS':
        return 'MECANISMOS';
      case 'PARAM_PERIODOS':
        return 'PERIODOS';
      default:
        return null;
    }
  });

  readonly institucionPrincipal = computed(() => {
    const list = this.instituciones();
    return list.find((i) => i.activo) || list[0] || null;
  });

  readonly departamentos = computed(() => this.catalogos()?.departamentos ?? []);

  readonly isAdmin = computed(() => this.auth.hasRole('AEA'));

  readonly canAccessCuerpoAcademico = computed(() =>
    this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_DEPARTAMENTO',
      'CONSULTA_INSTITUCIONAL',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA'
    )
  );

  readonly canManageCuerpoAcademico = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')
  );

  readonly canAccessInfraestructura = computed(() =>
    this.auth.hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD')
  );

  readonly canAccessAmbitos = computed(() => this.auth.hasRole('AEA'));

  ngOnInit(): void {
    forkJoin({
      instituciones: this.institucionService.listarInstituciones().pipe(catchError(() => of([]))),
      sedes: this.estructuraService.listarSedes().pipe(catchError(() => of([]))),
      catalogos: this.canAccessCuerpoAcademico()
        ? this.parametrosService.obtenerCatalogos(false).pipe(catchError(() => of(null)))
        : of(null),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ instituciones, sedes, catalogos }) => {
          this.instituciones.set(instituciones || []);
          this.sedes.set(sedes || []);
          this.catalogos.set(catalogos);
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false),
      });
  }

  seleccionarSeccion(sec: SeccionInstitucion): void {
    this.seccionActiva.set(sec);
  }

  recargarCatalogos(): void {
    if (!this.canAccessCuerpoAcademico()) return;
    this.parametrosService
      .obtenerCatalogos(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (catalogos) => this.catalogos.set(catalogos),
        error: () => {},
      });
  }
}
