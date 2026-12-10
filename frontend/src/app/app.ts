import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Auth } from './core/auth/auth';
import { NotificacionesCampanaComponent } from './core/notifications/notificaciones-campana/notificaciones-campana.component';

const ROL_LABELS: Record<string, string> = {
  ADMIN_SISTEMA: 'Administrador del Sistema',
  AEA: 'Área de Evaluación y Acreditación',
  SECRETARIA_ACADEMICA: 'Secretaría de Gestión Académica',
  CONSULTA_INSTITUCIONAL: 'Consulta Institucional',
  DIRECTOR_CARRERA: 'Director de Carrera',
  DIRECTOR_ESCUELA: 'Director de Escuela',
  DIRECTOR_DEPARTAMENTO: 'Director de Departamento',
  COMISION_AUTOEVALUACION: 'Comisión de Autoevaluación',
  DOCENTE: 'Docente',
  INFRAESTRUCTURA: 'Infraestructura',
  BEDELIA: 'Bedelía',
  HIGIENE_SEGURIDAD: 'Higiene y Seguridad',
  BIBLIOTECA: 'Biblioteca',
  PROVEEDOR_INFORMACION: 'Proveedor de Información',
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, NotificacionesCampanaComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly auth = inject(Auth);
  readonly session = toSignal(this.auth.currentSession$, { initialValue: this.auth.currentSession });
  readonly user = computed(() => this.session()?.user ?? null);

  readonly menuUsuarioAbierto = signal<boolean>(false);
  readonly userMenuPopover = viewChild<ElementRef<HTMLElement>>('userMenuPopover');

  readonly nombreUsuario = computed(() => {
    const u = this.user();
    return u?.displayName || u?.email?.split('@')[0] || 'admin';
  });

  readonly rolPrincipal = computed(() => {
    const roles = this.user()?.roleCodes ?? [];
    if (roles.length === 0) return 'Usuario';
    return ROL_LABELS[roles[0]] || roles[0];
  });

  readonly puedeVerEstructura = computed(() => {
    const roles = this.user()?.roleCodes ?? [];
    return roles.includes('ADMIN_SISTEMA') || roles.includes('AEA');
  });

  readonly puedeVerAutoevaluacion = computed(() => {
    const roles = this.user()?.roleCodes ?? [];
    return roles.some((r) =>
      [
        'ADMIN_SISTEMA',
        'AEA',
        'SECRETARIA_ACADEMICA',
        'DIRECTOR_ESCUELA',
        'DIRECTOR_CARRERA',
        'COMISION_AUTOEVALUACION',
        'DOCENTE',
        'INFRAESTRUCTURA',
        'BEDELIA',
        'HIGIENE_SEGURIDAD',
        'BIBLIOTECA',
      ].includes(r)
    );
  });

  readonly puedeVerInstitucion = computed(() => {
    const roles = this.user()?.roleCodes ?? [];
    return roles.some((r) =>
      [
        'ADMIN_SISTEMA',
        'AEA',
        'SECRETARIA_ACADEMICA',
        'DIRECTOR_DEPARTAMENTO',
        'CONSULTA_INSTITUCIONAL',
        'DIRECTOR_ESCUELA',
        'DIRECTOR_CARRERA',
        'INFRAESTRUCTURA',
        'BEDELIA',
        'HIGIENE_SEGURIDAD',
      ].includes(r)
    );
  });

  readonly puedeVerAcademica = computed(() => {
    const roles = this.user()?.roleCodes ?? [];
    return roles.some((r) =>
      [
        'ADMIN_SISTEMA',
        'AEA',
        'SECRETARIA_ACADEMICA',
        'DIRECTOR_DEPARTAMENTO',
        'CONSULTA_INSTITUCIONAL',
        'DIRECTOR_ESCUELA',
        'DIRECTOR_CARRERA',
        'INFRAESTRUCTURA',
        'BEDELIA',
      ].includes(r)
    );
  });

  onMenuToggle(event: Event): void {
    const newState = (event as Event & { newState?: string }).newState;
    this.menuUsuarioAbierto.set(newState === 'open');
  }

  cerrarMenuUsuario(): void {
    const el = this.userMenuPopover()?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    if (el && typeof el.hidePopover === 'function') {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Fallback silencioso si el navegador no soporta :popover-open
      }
    }
    this.menuUsuarioAbierto.set(false);
  }

  onSignOut(): void {
    this.cerrarMenuUsuario();
    this.auth.signOut();
  }
}
