package com.undec.acreditacion.infrastructure.auditoria.dto;

import java.time.Instant;
import java.util.UUID;

public record AutoevaluacionMovimientoDto(
        UUID id,
        UUID convocatoriaId,
        UUID procesoId,
        UUID carreraId,
        String carreraNombre,
        String dimension,
        String subseccion,
        String tipoEvento,
        String entidadTipo,
        UUID entidadId,
        String entidadEtiqueta,
        String resumen,
        String valorAnterior,
        String valorNuevo,
        String motivo,
        String origenCambio,
        UUID usuarioId,
        String usuarioNombre,
        String usuarioRol,
        Instant creadoEn
) {}
