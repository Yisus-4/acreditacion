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

import { Auth } from '../../core/auth/auth';
import { ConvocatoriaService } from '../../core/convocatorias/convocatoria.service';
import { ConvocatoriaResumen } from '../../core/convocatorias/models/convocatoria.model';
import { DesignacionParametrosService } from '../../core/designacion/designacion-parametros.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnInit {
  readonly auth = inject(Auth);
  private readonly convocatoriaService = inject(ConvocatoriaService);
  private readonly parametrosService = inject(DesignacionParametrosService);
  private readonly destroyRef = inject(DestroyRef);

  readonly anioActual = new Date().getFullYear();

  readonly convocatoriasEnCurso = signal<ConvocatoriaResumen[]>([]);
  readonly avancePorConvocatoria = signal<Record<string, number | null>>({});
  readonly cargandoConvocatorias = signal<boolean>(true);
  readonly departamentosCount = signal<number | null>(null);

  readonly carrerasEnEvaluacionCount = computed<number | null>(() => {
    if (!this.canAccessAcreditacion || this.cargandoConvocatorias()) {
      return null;
    }
    return this.convocatoriasEnCurso().reduce((acc, c) => {
      if (c.cantidadCarreras != null && c.cantidadCarreras > 0) {
        return acc + c.cantidadCarreras;
      }
      return acc + (c.carreraId ? 1 : 0);
    }, 0);
  });

  ngOnInit(): void {
    this.parametrosService
      .listarDepartamentos(false)
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((deptos) => {
        this.departamentosCount.set(deptos ? deptos.length : null);
      });

    if (!this.canAccessAcreditacion) {
      this.cargandoConvocatorias.set(false);
      return;
    }

    this.convocatoriaService
      .listarConvocatorias()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          const activas = list.filter(
            (c) => c.estado !== 'FINALIZADA' && c.estado !== 'CANCELADA',
          );
          this.convocatoriasEnCurso.set(activas);
          this.cargandoConvocatorias.set(false);
          this.cargarAvancesReales(activas);
        },
        error: () => this.cargandoConvocatorias.set(false),
      });
  }

  private cargarAvancesReales(activas: ConvocatoriaResumen[]): void {
    const conPlan = activas.filter((c) => !!c.planTrabajoCodigo);
    if (conPlan.length === 0) {
      return;
    }

    const llamadas = conPlan.map((c) =>
      this.convocatoriaService.obtenerPlanTrabajo(c.id).pipe(
        catchError(() => of(null)),
      ),
    );

    forkJoin(llamadas)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((planes) => {
        const mapa: Record<string, number | null> = {};
        conPlan.forEach((conv, idx) => {
          const plan = planes[idx];
          const actividades = plan?.actividades ?? [];
          if (actividades.length === 0) {
            mapa[conv.id] = null;
            return;
          }
          const completadas = actividades.filter(
            (a) => a.estado === 'COMPLETADA',
          ).length;
          mapa[conv.id] = Math.round((completadas / actividades.length) * 100);
        });
        this.avancePorConvocatoria.set(mapa);
      });
  }

  formatearFecha(iso?: string): string {
    if (!iso) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return `${match[3]}/${match[2]}/${match[1]}`;
  }

  etiquetaEstado(estado: string): string {
    switch (estado) {
      case 'EN_AUTOEVALUACION':
        return 'En autoevaluación';
      case 'INICIADA':
      case 'INICIADO':
        return 'Iniciada';
      case 'EN_CURSO':
        return 'En curso';
      default:
        return estado ? estado.replaceAll('_', ' ') : 'Activa';
    }
  }

  get canAccessAcreditacion(): boolean {
    return this.auth.hasAnyRole(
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
    );
  }

  get session() {
    return this.auth.currentSession;
  }

  get user() {
    return this.session?.user;
  }

  get isAdmin(): boolean {
    return this.auth.hasRole('AEA');
  }

  get canAccessEstructura(): boolean {
    return this.isAdmin;
  }

  get canAccessInstitucion(): boolean {
    return this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_DEPARTAMENTO',
      'CONSULTA_INSTITUCIONAL',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA',
      'INFRAESTRUCTURA',
      'BEDELIA',
      'HIGIENE_SEGURIDAD',
    );
  }

  get canAccessAcademica(): boolean {
    return this.auth.hasAnyRole(
      'AEA',
      'SECRETARIA_ACADEMICA',
      'DIRECTOR_DEPARTAMENTO',
      'CONSULTA_INSTITUCIONAL',
      'DIRECTOR_ESCUELA',
      'DIRECTOR_CARRERA',
      'INFRAESTRUCTURA',
      'BEDELIA',
    );
  }

  get canManageInstitutions(): boolean {
    return this.isAdmin;
  }

  get canAccessDatosCentrales(): boolean {
    return this.canAccessAcademica;
  }

  onSignOut(): void {
    this.auth.signOut();
  }
}
