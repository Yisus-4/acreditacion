import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/auth/auth';
import { ConvocatoriaService } from '../../../core/convocatorias/convocatoria.service';
import { ConvocatoriaResumen } from '../../../core/convocatorias/models/convocatoria.model';
import { EstructuraService, UnidadAcademicaResponse } from '../../../core/estructura/estructura.service';

@Component({
  selector: 'app-convocatoria-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './convocatoria-list.component.html',
  styleUrls: ['./convocatoria-list.component.scss'],
})
export class ConvocatoriaListComponent implements OnInit {
  private readonly convocatoriaService = inject(ConvocatoriaService);
  private readonly estructuraService = inject(EstructuraService);
  private readonly auth = inject(Auth);

  readonly convocatorias = signal<ConvocatoriaResumen[]>([]);
  readonly escuelas = signal<UnidadAcademicaResponse[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly filtroEscuelaId = signal<string>('');
  readonly filtroEstado = signal<string>('EN_CURSO');
  readonly filtroAnio = signal<string>('');
  readonly procesandoId = signal<string | null>(null);

  readonly canCreate = computed(() => this.auth.hasRole('AEA'));

  /** Solo ADMIN_SISTEMA puede cancelar (soft delete) o eliminar convocatorias. */
  readonly canCancelOrDelete = computed(() => this.auth.isSystemAdmin());

  ngOnInit(): void {
    this.cargarEscuelas();
    this.cargarConvocatorias();
  }

  cargarEscuelas(): void {
    this.estructuraService.listarUnidadesAcademicas().subscribe({
      next: (escuelas) => this.escuelas.set(escuelas.filter((e) => e.activo)),
      error: () => {},
    });
  }

  cargarConvocatorias(): void {
    this.loading.set(true);
    this.error.set(null);

    const filtro: any = {};
    if (this.filtroEscuelaId()) {
      filtro.unidadAcademicaId = this.filtroEscuelaId();
    }
    if (this.filtroEstado()) {
      filtro.estado = this.filtroEstado();
    }
    if (this.filtroAnio()) {
      const parsedAnio = parseInt(this.filtroAnio(), 10);
      if (!isNaN(parsedAnio)) {
        filtro.anio = parsedAnio;
      }
    }

    this.convocatoriaService.listarConvocatorias(filtro).subscribe({
      next: (data) => {
        this.convocatorias.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'No fue posible cargar las convocatorias.');
        this.loading.set(false);
      },
    });
  }

  limpiarFiltros(): void {
    this.filtroEscuelaId.set('');
    this.filtroEstado.set('EN_CURSO');
    this.filtroAnio.set('');
    this.cargarConvocatorias();
  }

  cancelarConvocatoria(c: ConvocatoriaResumen, event: Event): void {
    event.stopPropagation();
    if (!this.canCancelOrDelete()) {
      alert('Acción restringida: solo el Administrador del Sistema puede cancelar convocatorias.');
      return;
    }
    const motivo = window.prompt(
      `¿Desea cancelar la convocatoria "${c.codigo}" (baja lógica)?\n\n` +
        `La convocatoria dejará de mostrarse como "En curso" pero permanecerá en el historial (visible filtrando por "Todas" o "Canceladas").\n\n` +
        `Ingrese el motivo de cancelación (opcional):`
    );
    if (motivo === null) return;

    this.procesandoId.set(c.id);
    this.convocatoriaService.cancelarConvocatoria(c.id, motivo.trim()).subscribe({
      next: () => {
        this.procesandoId.set(null);
        this.cargarConvocatorias();
      },
      error: (err) => {
        this.procesandoId.set(null);
        this.error.set(err?.error?.error || err?.error?.message || 'No fue posible cancelar la convocatoria.');
      },
    });
  }

  eliminarConvocatoriaDev(c: ConvocatoriaResumen, event: Event): void {
    event.stopPropagation();
    if (!this.canCancelOrDelete()) {
      alert('Acción restringida: solo el Administrador del Sistema puede eliminar convocatorias.');
      return;
    }
    const ok = window.confirm(
      `¿Está seguro de que desea eliminar definitivamente la convocatoria "${c.codigo}"?\n\n` +
        `Esta acción eliminará la convocatoria y todos sus procesos de carrera vinculados en cascada.`
    );
    if (!ok) return;

    this.procesandoId.set(c.id);
    this.convocatoriaService.eliminarConvocatoria(c.id).subscribe({
      next: () => {
        this.procesandoId.set(null);
        this.cargarConvocatorias();
      },
      error: (err) => {
        this.procesandoId.set(null);
        this.error.set(err?.error?.error || err?.error?.message || 'No fue posible eliminar la convocatoria.');
      },
    });
  }
}
