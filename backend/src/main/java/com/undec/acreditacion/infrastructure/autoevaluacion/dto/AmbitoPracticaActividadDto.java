package com.undec.acreditacion.infrastructure.autoevaluacion.dto;

import java.time.Instant;
import java.util.UUID;

public record AmbitoPracticaActividadDto(
        UUID id,
        UUID ambitoPracticaId,
        UUID actividadCurricularId,
        String actividadCodigo,
        String actividadNombre,
        UUID planEstudioId,
        String planEstudioNombre,
        String carreraNombre,
        String observaciones,
        Instant creadoEn
) {
}
