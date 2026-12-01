import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Auth } from '../../../core/auth/auth';

@Component({
  selector: 'app-panel-academica',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './panel-academica.component.html',
  styleUrl: '../../estructura/panel-administracion/panel-administracion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelAcademicaComponent {
  private readonly auth = inject(Auth);

  readonly canManageCarreras = computed(() => this.auth.hasRole('AEA'));
  readonly canManageEstandares = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA')
  );
  readonly canManagePlanes = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA')
  );
  readonly canManageParametros = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA')
  );
  readonly canManageCuerpoAcademico = computed(() =>
    this.auth.hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')
  );
}
