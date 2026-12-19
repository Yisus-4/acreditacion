package com.undec.acreditacion.infrastructure.autoevaluacion.dto;

import java.time.Instant;
import java.util.UUID;

public record EquipamientoBibliotecaGt002Dto(
        UUID id,
        String denominacion,
        String tipoRecurso,
        UUID sedeId,
        String sedeNombre,
        UUID espacioFisicoId,
        String espacioFisicoNombre,
        Integer cantidad,
        Integer volumenesTitulos,
        String descripcion,
        String disponibilidadHoraria,
        String estadoOperativo,
        String responsableArea,
        String observaciones,
        Boolean esMaestro,
        UUID procesoId,
        Boolean activo,
        Instant creadoEn,
        Instant actualizadoEn
) {
}
