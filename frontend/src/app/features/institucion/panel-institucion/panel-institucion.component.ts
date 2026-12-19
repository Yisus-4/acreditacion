import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Auth } from '../../../core/auth/auth';
import { etiquetaConRefPrg002 } from '../../../core/config/prg002-referencias';
import { CatalogosDocentes } from '../../../core/designacion/designacion-parametros.models';
import { DesignacionParametrosService } from '../../../core/designacion/designacion-parametros.service';
import {
  EstructuraService,
  SedeLocalizacionResponse,
} from '../../../core/estructura/estructura.service';
import {
  InstitucionResponse,
  InstitucionService,
} from '../../../core/instituciones/institucion.service';
import { ActualizacionDocenteService } from '../../../core/institucion/actualizacion-docente.service';
import { ActualizacionDocenteComponent } from '../actualizacion-docente/actualizacion-docente.component';
import { AcademicaCuerpoAcademicoComponent } from '../../academica/academica-cuerpo-academico/academica-cuerpo-academico.component';
import {
  AcademicaDepartamentosParametrosComponent,
  TabParametro,
} from '../../academica/academica-departamentos-parametros/academica-departamentos-parametros.component';
import { InfraestructuraComponent } from '../../autoevaluacion/infraestructura/infraestructura.component';
import { AdminAmbitosPracticaComponent } from '../../estructura/admin-ambitos-practica/admin-ambitos-practica.component';

export type SeccionInstitucion =
  | 'DATOS_INSTITUCION'
  | 'CUERPO_ACADEMICO'
  | 'PARAM_DEPARTAMENTOS'
  | 'PARAM_CARGOS'
  | 'PARAM_DEDICACIONES'
  | 'PARAM_TIPOS'
  | 'PARAM_MECANISMOS'
  | 'PARAM_PERIODOS'
  | 'GT_009'
  | 'CUERPO_TRONCAL'
  | 'INFRAESTRUCTURA'
  | 'INFRA_GT002'
  | 'INFRA_GT003'
  | 'INFRA_RG005'
  | 'AMBITOS_PRACTICA'
  | 'AMBITO_FT008'
  | 'AMBITO_FT010'
  | 'AMBITO_FT011';

type SubItemDatos = 'DATOS_GENERALES' | 'SEDE_CENTRAL';

@Component({
  selector: 'app-panel-institucion',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    AcademicaDepartamentosParametrosComponent,
    AcademicaCuerpoAcademicoComponent,
    ActualizacionDocenteComponent,
    InfraestructuraComponent,
    AdminAmbitosPracticaComponent,
  ],
  template: `
    <div class="inst-layout">
      <!-- Sub-hero Ciruela con línea inferior dorada -->
      <header class="inst-hero" aria-labelledby="inst-hero-title">
        <div class="inst-hero__inner">
          <nav class="inst-breadcrumb" aria-label="Ruta de navegación">
            <a routerLink="/dashboard">Inicio</a>
            <span aria-hidden="true">/</span>
            <span>Institución</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Gestión de la Institución</span>
          </nav>
          <h1 id="inst-hero-title" class="inst-hero__title">Gestión de la Institución</h1>
          <p class="inst-hero__subtitle">
            Referencia sección Institución de CONEAU Global: datos institucionales heredados de Estructura, cuerpo académico completo, infraestructura y ámbitos de práctica.
          </p>
        </div>
      </header>

      <main class="inst-main">
        <!-- Navegación lateral estilo Propuesta A -->
        <aside class="coneau-sidebar" aria-label="Secciones de Gestión de la Institución">
          <div class="sidebar-group">
            <div class="sidebar-group__title">1. Datos de la Institución</div>
            <button
              type="button"
              class="sidebar-item"
              [class.active]="seccionActiva() === 'DATOS_INSTITUCION' && subItemDatos() === 'DATOS_GENERALES'"
              (click)="seleccionarDatos('DATOS_GENERALES')"
            >
              <span>Datos generales</span>
            </button>
            <button
              type="button"
              class="sidebar-item"
              [class.active]="seccionActiva() === 'DATOS_INSTITUCION' && subItemDatos() === 'SEDE_CENTRAL'"
              (click)="seleccionarDatos('SEDE_CENTRAL')"
            >
              <span>Sede central</span>
            </button>
          </div>

          @if (canAccessCuerpoAcademico()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">2. Cuerpo Académico</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_DEPARTAMENTOS'"
                (click)="seleccionarSeccion('PARAM_DEPARTAMENTOS')"
              >
                <span>Departamentos (Dptos.)</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_CARGOS'"
                (click)="seleccionarSeccion('PARAM_CARGOS')"
              >
                <span>{{ ref('Cargos', 'GT-008') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_DEDICACIONES'"
                (click)="seleccionarSeccion('PARAM_DEDICACIONES')"
              >
                <span>{{ ref('Dedicaciones', 'GT-008') }}</span>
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
                <span>{{ ref('Mecanismos de evaluación', 'GT-008') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'GT_009'"
                (click)="seleccionarSeccion('GT_009')"
              >
                <span>{{ ref('Actualización y perfeccionamiento docente', 'GT-009') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'PARAM_PERIODOS'"
                (click)="seleccionarSeccion('PARAM_PERIODOS')"
              >
                <span>Períodos académicos</span>
              </button>
              <a class="sidebar-item" routerLink="/designaciones">
                <span>Solicitudes de designación</span>
              </a>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'CUERPO_TRONCAL'"
                (click)="seleccionarSeccion('CUERPO_TRONCAL')"
              >
                <span>{{ ref('Cuerpo académico troncal', 'RG-010') }}</span>
              </button>
            </div>
          }

          @if (canAccessInfraestructura()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">3. Infraestructura</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'INFRA_GT002'"
                (click)="seleccionarSeccion('INFRA_GT002')"
              >
                <span>{{ ref('Equipamiento didáctico y centros de documentación', 'GT-002') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'INFRA_GT003'"
                (click)="seleccionarSeccion('INFRA_GT003')"
              >
                <span>{{ ref('Higiene y Seguridad', 'GT-003') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'INFRA_RG005'"
                (click)="seleccionarSeccion('INFRA_RG005')"
              >
                <span>{{ ref('Inmuebles y espacios', 'RG-005') }}</span>
              </button>
            </div>
          }

          @if (canAccessAmbitos()) {
            <div class="sidebar-group">
              <div class="sidebar-group__title">4. Ámbitos de práctica</div>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'AMBITO_FT008'"
                (click)="seleccionarSeccion('AMBITO_FT008')"
              >
                <span>{{ ref('Ámbitos de formación teórico-práctica', 'RG-006 y FT-008') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'AMBITO_FT010'"
                (click)="seleccionarSeccion('AMBITO_FT010')"
              >
                <span>{{ ref('Unidades demostrativas', 'FT-010') }}</span>
              </button>
              <button
                type="button"
                class="sidebar-item"
                [class.active]="seccionActiva() === 'AMBITO_FT011'"
                (click)="seleccionarSeccion('AMBITO_FT011')"
              >
                <span>{{ ref('Centros de atención médica', 'FT-011') }}</span>
              </button>
            </div>
          }
        </aside>

        <!-- Panel principal de contenido -->
        <div class="coneau-content">
          @if (enVistaEmbebida()) {
            <div class="embedded-nav">
              <button
                type="button"
                class="back-summary-btn"
                (click)="seleccionarDatos('DATOS_GENERALES')"
              >
                <span aria-hidden="true">←</span>
                <span>Volver al resumen de Gestión de la Institución</span>
              </button>
            </div>
          }

          @if (tabParametroActivo(); as tabActivo) {
            <app-academica-departamentos-parametros
              [embedded]="true"
              [forcedTab]="tabActivo"
              (catalogosActualizados)="recargarCatalogos()"
            />
          } @else if (seccionActiva() === 'CUERPO_TRONCAL') {
            <app-academica-cuerpo-academico [embedded]="true" />
          } @else if (seccionActiva() === 'GT_009') {
            <app-actualizacion-docente [embedded]="true" />
          } @else if (esSeccionInfraestructura()) {
            <app-infraestructura
              [embedded]="true"
              [forcedActividad]="forcedActividadInfra()"
            />
          } @else if (esSeccionAmbitos()) {
            <app-admin-ambitos-practica
              [embedded]="true"
              [forcedSeccion]="forcedSeccionAmbitos()"
            />
          } @else {
            <!-- 1. Datos de la Institución -->
            <section class="inst-card" aria-labelledby="sec1-title">
              <div class="card-head">
                <h2 id="sec1-title" class="card-title">1. Datos de la Institución</h2>
                @if (isAdmin()) {
                  <a class="link-estructura" routerLink="/admin/instituciones">
                    Editar en Estructura <span aria-hidden="true">→</span>
                  </a>
                }
              </div>

              @if (cargando()) {
                <p class="muted">Cargando información institucional…</p>
              } @else if (institucionPrincipal(); as inst) {
                <div class="info-columns">
                  <div class="info-col" [class.info-col--focus]="subItemDatos() === 'DATOS_GENERALES'">
                    <span class="info-eyebrow">DATOS GENERALES</span>
                    <p class="info-primary">
                      {{ inst.nombre }}@if (inst.sigla) { ({{ inst.sigla }}) }
                    </p>
                    <p class="info-secondary">
                      Máxima autoridad: {{ inst.maximaAutoridad?.nombreCompleto || 'Sin registrar' }}
                    </p>
                  </div>

                  <div class="info-col" [class.info-col--focus]="subItemDatos() === 'SEDE_CENTRAL'">
                    <span class="info-eyebrow">INFORMACIÓN DE LA SEDE CENTRAL</span>
                    <p class="info-primary">
                      {{ inst.sedeCentral?.direccionCompleta || 'Sin sede central cargada' }}@if (inst.sedeCentral?.codigoPostal) { · CP {{ inst.sedeCentral?.codigoPostal }} }
                    </p>
                    <p class="info-secondary">
                      {{ sedes().length }} {{ sedes().length === 1 ? 'sede / localización registrada' : 'sedes / localizaciones registradas' }}
                    </p>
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
              <section class="inst-card" aria-labelledby="sec2-title">
                <div class="card-head">
                  <h2 id="sec2-title" class="card-title">2. Cuerpo Académico</h2>
                  @if (isAdmin()) {
                    <a class="link-estructura" routerLink="/admin/departamentos">
                      Administrar departamentos <span aria-hidden="true">→</span>
                    </a>
                  }
                </div>

                <!-- Departamentos activos -->
                <div class="deptos-block">
                  <span class="info-eyebrow">
                    DEPARTAMENTOS ({{ departamentos().length }} {{ departamentos().length === 1 ? 'ACTIVO' : 'ACTIVOS' }})
                  </span>
                  @if (departamentos().length > 0) {
                    <ul class="deptos-list">
                      @for (d of departamentos(); track d.id) {
                        <li>{{ d.denominacion }}</li>
                      }
                    </ul>
                  } @else {
                    <p class="muted">Sin departamentos académicos registrados.</p>
                  }
                </div>

                <!-- Grilla 3x2 de 6 tiles -->
                <div class="catalog-grid">
                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('PARAM_CARGOS')"
                  >
                    <strong class="catalog-tile__title">Cargos</strong>
                    <span class="catalog-tile__desc">{{ resumenCargos() }}</span>
                  </button>

                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('PARAM_DEDICACIONES')"
                  >
                    <strong class="catalog-tile__title">Dedicaciones</strong>
                    <span class="catalog-tile__desc">{{ resumenDedicaciones() }}</span>
                  </button>

                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('PARAM_TIPOS')"
                  >
                    <strong class="catalog-tile__title">Tipos de designaciones</strong>
                    <span class="catalog-tile__desc">{{ resumenTipos() }}</span>
                  </button>

                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('PARAM_MECANISMOS')"
                  >
                    <strong class="catalog-tile__title">Mecanismos de evaluación</strong>
                    <span class="catalog-tile__desc">{{ resumenMecanismos() }}</span>
                  </button>

                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('GT_009')"
                  >
                    <strong class="catalog-tile__title">Actualización y perfeccionamiento</strong>
                    <span class="catalog-tile__desc">{{ resumenCapacitaciones() }}</span>
                  </button>

                  <button
                    type="button"
                    class="catalog-tile"
                    (click)="seleccionarSeccion('PARAM_PERIODOS')"
                  >
                    <strong class="catalog-tile__title">Períodos académicos</strong>
                    <span class="catalog-tile__desc">{{ resumenPeriodoActual() }}</span>
                  </button>
                </div>

                <!-- Leyenda y 2 botones sólidos lado a lado -->
                <div class="cuerpo-actions">
                  <p class="cuerpo-actions__legend">
                    Gestión de solicitudes de designación docente y cuerpo académico troncal
                  </p>
                  <div class="cuerpo-actions__row">
                    <a class="btn-plum" routerLink="/designaciones">
                      <span>SOLICITUDES DE DESIGNACIÓN</span>
                      <span aria-hidden="true">→</span>
                    </a>
                    <button
                      type="button"
                      class="btn-plum"
                      (click)="seleccionarSeccion('CUERPO_TRONCAL')"
                    >
                      <span>CUERPO ACADÉMICO TRONCAL</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </section>
            }

            <!-- 3. Infraestructura y 4. Ámbitos de práctica -->
            @if (canAccessInfraestructura() || canAccessAmbitos()) {
              <div class="bottom-cards-grid">
                @if (canAccessInfraestructura()) {
                  <section class="inst-card inst-card--accent" aria-labelledby="sec3-title">
                    <h2 id="sec3-title" class="card-title">3. Infraestructura</h2>
                    <p class="card-desc">
                      Equipamiento didáctico, centros de documentación (biblioteca), higiene y seguridad e inmuebles.
                    </p>
                    <button
                      type="button"
                      class="btn-plum"
                      (click)="seleccionarSeccion('INFRA_RG005')"
                    >
                      <span>GESTIONAR INFRAESTRUCTURA</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </section>
                }

                @if (canAccessAmbitos()) {
                  <section class="inst-card inst-card--accent" aria-labelledby="sec4-title">
                    <h2 id="sec4-title" class="card-title">4. Ámbitos de práctica</h2>
                    <p class="card-desc">
                      Ámbitos de formación teórico-práctica (Laboratorios, unidades de enseñanza, salas, gabinetes, otros)
                    </p>
                    <button
                      type="button"
                      class="btn-plum"
                      (click)="seleccionarSeccion('AMBITO_FT008')"
                    >
                      <span>GESTIONAR ÁMBITOS</span>
                      <span aria-hidden="true">→</span>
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
  styles: [
    `
      .inst-layout {
        min-height: calc(100dvh - 65px);
        background-color: #f6f4f5;
        display: flex;
        flex-direction: column;
        font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
      }

      /* ── Sub-hero Ciruela ── */
      .inst-hero {
        background: linear-gradient(135deg, #5c2d41 0%, #7c3f58 100%);
        border-bottom: 4px solid #e5b115;
        color: #ffffff;
        padding: 24px 32px 28px;

        @media (max-width: 768px) {
          padding: 20px 16px 24px;
        }

        &__inner {
          max-width: 1320px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        &__title {
          margin: 0;
          font-size: clamp(1.5rem, 2.4vw, 1.875rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.2;
          color: #ffffff;
        }

        &__subtitle {
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.88);
          max-width: 82ch;
        }
      }

      .inst-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 12.5px;
        color: rgba(255, 255, 255, 0.82);

        a {
          color: #ffffff;
          text-decoration: none;
          font-weight: 500;

          &:hover {
            text-decoration: underline;
          }

          &:focus-visible {
            outline: 2px solid #e5b115;
            outline-offset: 2px;
            border-radius: 2px;
          }
        }
      }

      /* ── Layout principal con sidebar ── */
      .inst-main {
        max-width: 1320px;
        width: 100%;
        margin: 0 auto;
        padding: 24px 32px 48px;
        display: grid;
        grid-template-columns: 276px minmax(0, 1fr);
        gap: 24px;
        align-items: start;
        box-sizing: border-box;

        @media (max-width: 960px) {
          grid-template-columns: 1fr;
          padding: 20px 16px 36px;
        }
      }

      .coneau-sidebar {
        background: var(--color-surface, #ffffff);
        border: 1px solid #e6dfe3;
        border-radius: 10px;
        padding: 16px 14px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        box-shadow: 0 2px 6px rgba(31, 26, 29, 0.04);
        position: sticky;
        top: 84px;

        @media (max-width: 960px) {
          position: static;
        }
      }

      .sidebar-group {
        display: flex;
        flex-direction: column;
        gap: 3px;

        &__title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--color-text-muted, #5a4a53);
          padding: 4px 10px 6px;
        }
      }

      .sidebar-item {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        width: 100%;
        text-align: left;
        padding: 7px 10px;
        border-radius: 6px;
        border: none;
        background: transparent;
        color: var(--color-text, #1f1a1d);
        font-size: 13px;
        font-weight: 400;
        line-height: 1.35;
        text-decoration: none;
        cursor: pointer;
        font-family: inherit;
        transition: background-color 0.15s ease, color 0.15s ease;

        &:hover {
          background: #f6eef2;
          color: #5c2d41;
        }

        &:focus-visible {
          outline: 2px solid #7c3f58;
          outline-offset: -2px;
        }

        &.active {
          background: #f6eef2;
          color: #5c2d41;
          font-weight: 700;
        }
      }

      /* ── Área de contenido derecho ── */
      .coneau-content {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
        container-type: inline-size;
      }

      .embedded-nav {
        display: flex;
        align-items: center;
      }

      .back-summary-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        background: var(--color-surface, #ffffff);
        border: 1px solid #dfd3d9;
        border-radius: 6px;
        color: #5c2d41;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;

        &:hover {
          background: #f6eef2;
          border-color: #c6b2bc;
        }
      }

      .inst-card {
        background: var(--color-surface, #ffffff);
        border: 1px solid #e6dfe3;
        border-radius: 10px;
        padding: 22px 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        box-shadow: 0 2px 6px rgba(31, 26, 29, 0.04);

        &--accent {
          border-top: 4px solid #7c3f58;
        }
      }

      .card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .card-title {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
        color: var(--color-text, #1f1a1d);
        line-height: 1.3;
      }

      .card-desc {
        margin: 0;
        font-size: 13.5px;
        color: var(--color-text-muted, #5a4a53);
        line-height: 1.5;
        flex: 1;
      }

      .link-estructura {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12.5px;
        font-weight: 600;
        color: #7c3f58;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }

      /* ── Sección 1: Datos de la Institución ── */
      .info-columns {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;

        @media (max-width: 720px) {
          grid-template-columns: 1fr;
        }
      }

      @supports (container-type: inline-size) {
        @media (max-width: 720px) {
          .info-columns {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @container (max-width: 560px) {
          .info-columns {
            grid-template-columns: 1fr;
          }
        }
      }

      .info-col {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 4px 0;
        border-radius: 6px;
        transition: background-color 0.15s ease;

        &--focus {
          padding: 4px 0;
        }
      }

      .info-eyebrow {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--color-text-muted, #5a4a53);
      }

      .info-primary {
        margin: 2px 0 0;
        font-size: 14.5px;
        font-weight: 700;
        color: var(--color-text, #1f1a1d);
        line-height: 1.35;
      }

      .info-secondary {
        margin: 0;
        font-size: 13px;
        color: var(--color-text-muted, #5a4a53);
        line-height: 1.4;
      }

      /* ── Sección 2: Departamentos + Grilla 3x2 + Botones ── */
      .deptos-block {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .deptos-list {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 3px;

        li {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--color-text, #1f1a1d);
          line-height: 1.4;
        }
      }

      .catalog-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;

        @media (max-width: 900px) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        @media (max-width: 560px) {
          grid-template-columns: 1fr;
        }
      }

      @supports (container-type: inline-size) {
        @media (max-width: 900px) {
          .catalog-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .catalog-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @container (max-width: 720px) {
          .catalog-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @container (max-width: 460px) {
          .catalog-grid {
            grid-template-columns: 1fr;
          }
        }
      }

      .catalog-tile {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;
        width: 100%;
        min-height: 76px;
        padding: 14px 16px;
        background-color: #f4f3f3;
        border: 1px solid #e2dde0;
        border-radius: 8px;
        text-align: left;
        font-family: inherit;
        cursor: pointer;
        color: var(--color-text, #1f1a1d);
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;

        &:hover {
          border-color: #7c3f58;
          background-color: #f6eef2;
          box-shadow: 0 2px 6px rgba(124, 63, 88, 0.08);
        }

        &:focus-visible {
          outline: 2px solid #7c3f58;
          outline-offset: 2px;
        }

        &__title {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--color-text, #1f1a1d);
          line-height: 1.3;
        }

        &__desc {
          font-size: 12.5px;
          color: var(--color-text-muted, #5a4a53);
          line-height: 1.35;
        }
      }

      .cuerpo-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 4px;

        &__legend {
          margin: 0;
          font-size: 13px;
          color: var(--color-text-muted, #5a4a53);
        }

        &__row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;

          @media (max-width: 640px) {
            grid-template-columns: 1fr;
          }
        }
      }

      @supports (container-type: inline-size) {
        @media (max-width: 640px) {
          .cuerpo-actions__row {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @container (max-width: 540px) {
          .cuerpo-actions__row {
            grid-template-columns: 1fr;
          }
        }
      }

      /* ── Tarjetas inferiores: 3. Infraestructura y 4. Ámbitos ── */
      .bottom-cards-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;
        align-items: stretch;

        @media (max-width: 720px) {
          grid-template-columns: 1fr;
        }
      }

      @supports (container-type: inline-size) {
        @media (max-width: 720px) {
          .bottom-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @container (max-width: 600px) {
          .bottom-cards-grid {
            grid-template-columns: 1fr;
          }
        }
      }

      /* ── Botón sólido Ciruela ── */
      .btn-plum {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        padding: 11px 16px;
        border-radius: 6px;
        border: none;
        background-color: #7c3f58;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        text-decoration: none;
        font-family: inherit;
        cursor: pointer;
        box-sizing: border-box;
        transition: background-color 0.15s ease;

        &:hover {
          background-color: #5c2d41;
        }

        &:focus-visible {
          outline: 2px solid #4e3441;
          outline-offset: 2px;
        }

        &--inline {
          width: auto;
          align-self: flex-start;
        }
      }

      .muted {
        font-size: 13.5px;
        color: var(--color-text-muted, #5a4a53);
        margin: 0;
        line-height: 1.45;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelInstitucionComponent implements OnInit {
  private readonly auth = inject(Auth);
  private readonly institucionService = inject(InstitucionService);
  private readonly estructuraService = inject(EstructuraService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly actualizacionDocenteService = inject(ActualizacionDocenteService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ref = etiquetaConRefPrg002;

  readonly seccionActiva = signal<SeccionInstitucion>('DATOS_INSTITUCION');
  readonly subItemDatos = signal<SubItemDatos>('DATOS_GENERALES');
  readonly cargando = signal(true);
  readonly instituciones = signal<InstitucionResponse[]>([]);
  readonly sedes = signal<SedeLocalizacionResponse[]>([]);
  readonly catalogos = signal<CatalogosDocentes | null>(null);
  readonly cantidadCapacitaciones = signal<number | null>(null);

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

  readonly esSeccionInfraestructura = computed(() => {
    const s = this.seccionActiva();
    return (
      s === 'INFRAESTRUCTURA' ||
      s === 'INFRA_GT002' ||
      s === 'INFRA_GT003' ||
      s === 'INFRA_RG005'
    );
  });

  readonly esSeccionAmbitos = computed(() => {
    const s = this.seccionActiva();
    return (
      s === 'AMBITOS_PRACTICA' ||
      s === 'AMBITO_FT008' ||
      s === 'AMBITO_FT010' ||
      s === 'AMBITO_FT011'
    );
  });

  readonly forcedActividadInfra = computed<
    'INFRAESTRUCTURA' | 'HIGIENE_SEGURIDAD' | 'EQUIPAMIENTO_BIBLIOTECA' | null
  >(() => {
    switch (this.seccionActiva()) {
      case 'INFRA_GT002':
        return 'EQUIPAMIENTO_BIBLIOTECA';
      case 'INFRA_GT003':
        return 'HIGIENE_SEGURIDAD';
      case 'INFRA_RG005':
        return 'INFRAESTRUCTURA';
      default:
        return null;
    }
  });

  readonly forcedSeccionAmbitos = computed<
    'TEORICO_PRACTICA' | 'UNIDADES_DEMOSTRATIVAS' | 'CAM' | null
  >(() => {
    switch (this.seccionActiva()) {
      case 'AMBITO_FT008':
        return 'TEORICO_PRACTICA';
      case 'AMBITO_FT010':
        return 'UNIDADES_DEMOSTRATIVAS';
      case 'AMBITO_FT011':
        return 'CAM';
      default:
        return null;
    }
  });

  readonly enVistaEmbebida = computed(() => {
    const s = this.seccionActiva();
    return s !== 'DATOS_INSTITUCION' && s !== 'CUERPO_ACADEMICO';
  });

  readonly institucionPrincipal = computed(() => {
    const list = this.instituciones();
    return list.find((i) => i.activo) || list[0] || null;
  });

  readonly departamentos = computed(() => this.catalogos()?.departamentos ?? []);

  readonly resumenCargos = computed(() => {
    const n = this.catalogos()?.cargos?.length;
    if (!n) return 'Jerarquías docentes';
    return `${n} ${n === 1 ? 'jerarquía activa' : 'jerarquías activas'}`;
  });

  readonly resumenDedicaciones = computed(() => {
    const list = this.catalogos()?.dedicaciones ?? [];
    if (list.length === 0) return 'Exclusiva, Parcial, Simple';
    return list
      .slice(0, 3)
      .map((d) => d.nombre)
      .join(', ');
  });

  readonly resumenTipos = computed(() => {
    const list = this.catalogos()?.tiposDesignacion ?? [];
    if (list.length === 0) return 'Regular / Interino';
    return list
      .slice(0, 2)
      .map((t) => t.nombre)
      .join(' / ');
  });

  readonly resumenMecanismos = computed(() => {
    const n = this.catalogos()?.mecanismosEvaluacion?.length;
    if (!n) return 'Mecanismos de evaluación';
    return `${n} ${n === 1 ? 'mecanismo vigente' : 'mecanismos vigentes'}`;
  });

  readonly resumenCapacitaciones = computed(() => {
    const n = this.cantidadCapacitaciones();
    if (n === null || n === 0) return 'Capacitaciones docentes';
    return `${n} ${n === 1 ? 'capacitación docente' : 'capacitaciones docentes'}`;
  });

  readonly resumenPeriodoActual = computed(() => {
    const list = this.catalogos()?.periodos ?? [];
    const actual = list.find((p) => p.esActual) ?? list[0];
    if (!actual) return 'Ciclos lectivos vigentes';
    return `${actual.denominacion} ${actual.esActual ? 'actual' : ''}`.trim();
  });

  readonly isAdmin = computed(() => this.auth.hasRole('AEA'));

  readonly canAccessCuerpoAcademico = computed(() =>
    this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_DEPARTAMENTO',
      'CONSULTA_INSTITUCIONAL',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA',
    ),
  );

  readonly canManageCuerpoAcademico = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO'),
  );

  readonly canAccessInfraestructura = computed(() =>
    this.auth.hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA'),
  );

  readonly canAccessAmbitos = computed(() => this.auth.hasRole('AEA'));

  ngOnInit(): void {
    forkJoin({
      instituciones: this.institucionService
        .listarInstituciones()
        .pipe(catchError(() => of([]))),
      sedes: this.estructuraService.listarSedes().pipe(catchError(() => of([]))),
      catalogos: this.canAccessCuerpoAcademico()
        ? this.parametrosService.obtenerCatalogos(false).pipe(catchError(() => of(null)))
        : of(null),
      capacitaciones: this.canAccessCuerpoAcademico()
        ? this.actualizacionDocenteService.listar().pipe(catchError(() => of([])))
        : of([]),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ instituciones, sedes, catalogos, capacitaciones }) => {
          this.instituciones.set(instituciones || []);
          this.sedes.set(sedes || []);
          this.catalogos.set(catalogos);
          this.cantidadCapacitaciones.set(
            (capacitaciones || []).filter((c) => c.activo !== false).length,
          );
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false),
      });
  }

  seleccionarDatos(sub: SubItemDatos): void {
    this.subItemDatos.set(sub);
    this.seccionActiva.set('DATOS_INSTITUCION');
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
