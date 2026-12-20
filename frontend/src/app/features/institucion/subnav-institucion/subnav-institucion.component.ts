import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../../core/auth/auth';

@Component({
  selector: 'app-subnav-institucion',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="institucion-header">
      <nav class="breadcrumb-nav" aria-label="Ruta de navegación institucional">
        <a routerLink="/dashboard" class="breadcrumb-link" title="Ir a la Pantalla Principal">
          Inicio
        </a>
        <span class="breadcrumb-separator">/</span>
        <a routerLink="/institucion" class="breadcrumb-link" title="Ir a Gestión de la Institución">
          Gestión de la Institución
        </a>
        <span class="breadcrumb-separator">/</span>
        <a [routerLink]="getSeccionRoute()" class="breadcrumb-link breadcrumb-current">
          {{ seccionActual() }}
        </a>
      </nav>
      <nav class="subnav-tabs-bar" aria-label="Navegación Gestión de la Institución">
        <a
          routerLink="/institucion"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          class="subnav-tab"
        >
          Institución (Resumen)
        </a>
        @if (canAccessCuerpoAcademico()) {
          <a routerLink="/institucion/parametros-docentes" routerLinkActive="active" class="subnav-tab">
            Parámetros Cuerpo Académico
          </a>
          <a routerLink="/designaciones" routerLinkActive="active" class="subnav-tab">
            Solicitudes de Designación
          </a>
          <a routerLink="/institucion/cuerpo-academico" routerLinkActive="active" class="subnav-tab">
            Cuerpo Académico Troncal
          </a>
        }
        @if (canAccessInfraestructura()) {
          <a routerLink="/admin/infraestructura" routerLinkActive="active" class="subnav-tab">
            Infraestructura
          </a>
        }
        @if (canAccessAmbitos()) {
          <a routerLink="/admin/ambitos-practica" routerLinkActive="active" class="subnav-tab">
            Ámbitos de Práctica
          </a>
        }
      </nav>
    </header>
  `,
  styles: [`
    .institucion-header {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 24px;
    }
    .breadcrumb-nav {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 14px;
      color: var(--color-text-muted, #5a4a53);
    }
    .breadcrumb-link {
      color: var(--color-text-muted, #5a4a53);
      text-decoration: none;
      font-weight: 500;
      &:hover {
        color: var(--color-primary-dark, #6b4c5b);
        text-decoration: underline;
      }
      &.breadcrumb-current {
        color: var(--color-text, #1f1a1d);
        font-weight: 600;
      }
    }
    .breadcrumb-separator {
      color: #9ca3af;
      font-size: 13px;
      user-select: none;
    }
    .subnav-tabs-bar {
      display: flex;
      gap: 24px;
      align-items: flex-start;
      border-bottom: 1px solid var(--border-color, #e5e7eb);
      width: 100%;
      flex-wrap: wrap;
    }
    .subnav-tab {
      display: flex;
      flex-direction: column;
      padding: 10px 0;
      font-size: 15px;
      color: var(--color-text-muted, #5a4a53);
      text-decoration: none;
      font-weight: 400;
      position: relative;
      transition: color 0.15s ease;
      &:hover {
        color: var(--color-text, #1f1a1d);
      }
      &.active {
        font-weight: 700;
        color: var(--color-primary-dark, #6b4c5b);
        border-bottom: 3px solid var(--color-secondary, #e5b115);
        margin-bottom: -1px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubnavInstitucionComponent {
  private readonly auth = inject(Auth);
  readonly seccionActual = input.required<string>();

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

  readonly canAccessInfraestructura = computed(() =>
    this.auth.hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA')
  );

  readonly canAccessAmbitos = computed(() => this.auth.hasRole('AEA'));

  getSeccionRoute(): string {
    switch (this.seccionActual()) {
      case 'Parámetros Cuerpo Académico':
        return '/institucion/parametros-docentes';
      case 'Solicitudes de Designación':
        return '/designaciones';
      case 'Cuerpo Académico Troncal':
        return '/institucion/cuerpo-academico';
      case 'Infraestructura':
        return '/admin/infraestructura';
      case 'Ámbitos de práctica':
      case 'Ámbitos de Práctica':
        return '/admin/ambitos-practica';
      default:
        return '/institucion';
    }
  }
}
