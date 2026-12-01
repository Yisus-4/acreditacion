import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import { NormativaService } from '../../../core/normativa/services/normativa.service';
import {
  METADATOS_DOCUMENTOS_NORMATIVA,
  RevisarNormativaRequest,
  TipoDocumentoNormativa,
  formatearEstadoNormativa,
} from '../../../core/normativa/models/normativa.model';
import { BandejaCargaNormativaComponent } from '../bandeja-carga-normativa/bandeja-carga-normativa.component';
import { HojaInfoTabularComponent } from '../hoja-info-tabular/hoja-info-tabular.component';
import { ModalRevisarNormativaComponent } from '../modal-revisar-normativa/modal-revisar-normativa.component';

@Component({
  selector: 'app-normativa-detalle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BandejaCargaNormativaComponent,
    HojaInfoTabularComponent,
    ModalRevisarNormativaComponent,
  ],
  templateUrl: './normativa-detalle.component.html',
  styleUrls: ['./normativa-detalle.component.scss'],
})
export class NormativaDetalleComponent implements OnInit, OnChanges {
  private readonly normativaService = inject(NormativaService);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);

  @Input() procesoId = '';
  @Input() planTrabajoId = '';
  @Input() procesoCodigo = '';
  @Input() carreraNombre = '';
  @Input() embedded = false;
  @Output() normativaActualizada = new EventEmitter<void>();

  readonly vistaActiva = signal<'BANDEJA' | 'HOJA_INFO'>('BANDEJA');
  readonly modalRevisarAbierto = signal<boolean>(false);
  readonly errorRevision = signal<string | null>(null);
  readonly alertMensaje = signal<{ tipo: 'success' | 'error'; texto: string } | null>(null);
  readonly diasPlazoInput = signal<number>(5);
  readonly fechaPlazoInput = signal<string>('');
  readonly editandoPlazo = signal<boolean>(false);

  readonly detalle = this.normativaService.detalle;
  readonly loading = this.normativaService.loading;
  readonly actionLoading = this.normativaService.actionLoading;
  readonly porcentajeAvance = this.normativaService.porcentajeAvance;
  readonly puedeEnviar = this.normativaService.puedeEnviar;
  readonly tieneDocumentosObservadosPendientes = this.normativaService.tieneDocumentosObservadosPendientes;
  readonly esCompletada = this.normativaService.esCompletada;
  readonly esEnviadaRevision = this.normativaService.esEnviadaRevision;
  readonly esObservada = this.normativaService.esObservada;

  readonly documentosObservadosPendientes = computed(() =>
    (this.detalle()?.documentos ?? []).filter((d) => d.observado)
  );

  readonly esAeaOAdmin = computed(() => {
    const roles = this.auth.currentSession?.user?.roleCodes ?? [];
    return roles.includes('AEA');
  });

  readonly puedeEditarBorradores = computed(() => {
    if (!this.auth.hasAnyRole('AEA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA')) {
      return false;
    }
    const d = this.detalle();
    if (!d) return true;
    const estadosEditables = ['SOLICITADA', 'EN_CARGA_BORRADOR', 'OBSERVADA', 'PENDIENTE_SOLICITUD'];
    return estadosEditables.includes(d.estado);
  });

  formatearEstado(estado?: string | null): string {
    return formatearEstadoNormativa(estado);
  }

  obtenerTituloTipoDocumento(tipo: TipoDocumentoNormativa): string {
    return METADATOS_DOCUMENTOS_NORMATIVA[tipo]?.titulo || tipo;
  }

  ngOnInit(): void {
    if (!this.procesoId) {
      this.procesoId = this.route.snapshot.paramMap.get('id') || '';
    }
    if (this.procesoId) {
      this.cargarDatos();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['procesoId'] && !changes['procesoId'].isFirstChange() && this.procesoId) {
      this.cargarDatos();
    }
  }

  cargarDatos(): void {
    this.normativaService.obtenerDetalle(this.procesoId).subscribe({
      next: (d) => {
        if (d?.diasHabilesPlazo) {
          this.diasPlazoInput.set(d.diasHabilesPlazo);
        }
      },
      error: (err) => {
        // Si no existe solicitud aún (404), queda en estado PENDIENTE_SOLICITUD
        if (err?.status !== 404) {
          this.mostrarAlerta('error', err?.error?.error || 'No se pudo cargar la información de normativa.');
        }
      },
    });
  }

  obtenerFechaMinimaPlazo(): string {
    const actual = this.detalle()?.fechaLimiteEntrega;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    let base = hoy;
    if (actual) {
      const fActual = new Date(actual + 'T00:00:00');
      if (!isNaN(fActual.getTime()) && fActual > base) {
        base = fActual;
      }
    }
    const min = new Date(base);
    min.setDate(min.getDate() + 1);
    return min.toISOString().split('T')[0];
  }

  abrirEdicionPlazoNormativa(): void {
    this.fechaPlazoInput.set(this.obtenerFechaMinimaPlazo());
    this.editandoPlazo.set(true);
  }

  guardarPlazoNormativa(): void {
    const nuevaFecha = this.fechaPlazoInput();
    const minFecha = this.obtenerFechaMinimaPlazo();
    if (!nuevaFecha || nuevaFecha < minFecha) {
      this.mostrarAlerta('error', `El nuevo plazo debe ser posterior al plazo vigente (mínimo ${minFecha}). No se puede volver hacia atrás.`);
      return;
    }
    this.normativaService.solicitarNormativa(this.procesoId, {
      nuevaFechaLimite: nuevaFecha,
      observaciones: this.detalle()?.observacionesSolicitud || 'Extensión de plazo configurada por AEA.'
    }).subscribe({
      next: () => {
        this.editandoPlazo.set(false);
        this.mostrarAlerta('success', `Nuevo plazo extendido registrado hasta ${nuevaFecha} y añadido al seguimiento de actividades.`);
        this.normativaActualizada.emit();
      },
      error: (err) => {
        this.mostrarAlerta('error', err?.error?.error || err?.error?.message || 'No se pudo actualizar el plazo.');
      }
    });
  }

  cambiarVista(vista: 'BANDEJA' | 'HOJA_INFO'): void {
    this.vistaActiva.set(vista);
  }

  onSubirDocumento(event: { tipo: TipoDocumentoNormativa; archivo: File }): void {
    this.normativaService.cargarBorrador(this.procesoId, event.tipo, event.archivo).subscribe({
      next: () => {
        this.mostrarAlerta('success', `Archivo '${event.archivo.name}' cargado exitosamente.`);
      },
      error: (err) => {
        this.mostrarAlerta('error', err?.error?.error || 'Error al subir el archivo.');
      },
    });
  }

  onEliminarDocumento(documentoId: string): void {
    this.normativaService.eliminarBorrador(this.procesoId, documentoId).subscribe({
      next: () => {
        this.mostrarAlerta('success', 'Documento borrador eliminado con éxito.');
      },
      error: (err) => {
        this.mostrarAlerta('error', err?.error?.error || 'Error al eliminar el documento.');
      },
    });
  }

  onDescargarDocumento(event: { documentoId: string; nombreArchivo: string }): void {
    this.normativaService.descargarDocumento(this.procesoId, event.documentoId, event.nombreArchivo);
  }

  onEnviarDefinitiva(): void {
    if (!confirm('¿Confirma el envío definitivo de la documentación a revisión por el Área de Evaluación y Acreditación (AEA)? Una vez enviada, no podrá modificar los borradores.')) {
      return;
    }

    this.normativaService.enviarDefinitiva(this.procesoId).subscribe({
      next: () => {
        this.mostrarAlerta('success', 'Normativa enviada formalmente a revisión por AEA.');
        this.normativaActualizada.emit();
      },
      error: (err) => {
        this.mostrarAlerta('error', err?.error?.error || 'Error al enviar la normativa definitiva.');
      },
    });
  }

  abrirModalRevisar(): void {
    this.errorRevision.set(null);
    this.modalRevisarAbierto.set(true);
  }

  cerrarModalRevisar(): void {
    this.errorRevision.set(null);
    this.modalRevisarAbierto.set(false);
  }

  confirmarRevision(request: RevisarNormativaRequest): void {
    this.errorRevision.set(null);
    this.normativaService.revisarNormativa(this.procesoId, request).subscribe({
      next: () => {
        this.cerrarModalRevisar();
        const msg =
          request.decision === 'APROBADO'
            ? 'Normativa aprobada exitosamente. La Actividad 2 ha sido completada.'
            : 'Observaciones emitidas y enviadas al usuario asignado (Dirección de Carrera) para subsanación.';
        this.mostrarAlerta('success', msg);
        this.normativaActualizada.emit();
      },
      error: (err) => {
        const msg = err?.error?.error || err?.error?.message || 'Error al dictaminar sobre la normativa.';
        this.errorRevision.set(msg);
        this.mostrarAlerta('error', msg);
      },
    });
  }

  onExportarExcel(planId: string): void {
    this.normativaService.exportarHojaInfoExcel(planId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Hoja_INFO_PlanTrabajo_${planId}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.mostrarAlerta('error', 'Error al generar la Hoja INFO en formato Excel.');
      },
    });
  }

  private mostrarAlerta(tipo: 'success' | 'error', texto: string): void {
    this.alertMensaje.set({ tipo, texto });
    setTimeout(() => {
      this.alertMensaje.set(null);
    }, 6000);
  }
}
