package com.undec.acreditacion.infrastructure.institucion.dto;

import java.time.LocalDate;
import java.util.UUID;

public record GuardarActualizacionDocenteGt009Request(
        String denominacion,
        String tipoActividad,
        Integer anio,
        LocalDate fechaInicio,
        LocalDate fechaFin,
        Integer cargaHoraria,
        String institucionOrganizadora,
        UUID departamentoAcademicoId,
        String resolucionAprobacion,
        Integer cantidadDocentesParticipantes,
        String destinatarios,
        String objetivos,
        String observaciones
) {
}
