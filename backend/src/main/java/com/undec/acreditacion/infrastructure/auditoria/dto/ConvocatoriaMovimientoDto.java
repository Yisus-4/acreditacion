package com.undec.acreditacion.infrastructure.auditoria.dto;

import java.time.Instant;
import java.util.UUID;

public record ConvocatoriaMovimientoDto(
        UUID id,
        UUID convocatoriaId,
        UUID procesoId,
        UUID actividadId,
        String etapa,
        String entidadTipo,
        UUID entidadId,
        String tipoEvento,
        String resumen,
        String estadoAnterior,
        String estadoNuevo,
        String motivo,
        String detalle,
        UUID usuarioId,
        String usuarioNombre,
        String usuarioRol,
        Instant ocurridoEn
) {}
