package com.undec.acreditacion.infrastructure.institucion.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ActualizacionDocenteGt009Dto(
        UUID id,
        String denominacion,
        String tipoActividad,
        Integer anio,
        LocalDate fechaInicio,
        LocalDate fechaFin,
        Integer cargaHoraria,
        String institucionOrganizadora,
        UUID departamentoAcademicoId,
        String departamentoAcademicoNombre,
        String resolucionAprobacion,
        Integer cantidadDocentesParticipantes,
        String destinatarios,
        String objetivos,
        String observaciones,
        boolean activo,
        Instant creadoEn,
        Instant actualizadoEn
) {
}
