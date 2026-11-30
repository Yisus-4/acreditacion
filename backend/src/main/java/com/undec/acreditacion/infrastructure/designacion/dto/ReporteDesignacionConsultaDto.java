package com.undec.acreditacion.infrastructure.designacion.dto;

import java.util.List;
import java.util.UUID;

public record ReporteDesignacionConsultaDto(
        int totalDocentesUnicos,
        int totalDesignacionesActivas,
        int totalHorasDedicacion,
        int totalHorasClases,
        int totalHorasInvestigacion,
        int totalHorasExtension,
        int totalHorasGestion,
        int totalHorasDireccionTesis,
        int totalHorasOtras,
        int cantidadConAlertaHoras,
        int asignacionesClases,
        int asignacionesSoloFinales,
        List<ResumenConteoHorasDto> resumenPorCargo,
        List<ResumenConteoHorasDto> resumenPorDedicacion,
        List<FilaReporteDesignacionDto> filas
) {
    public record ResumenConteoHorasDto(
            String nombre,
            int cantidadDesignaciones,
            int totalHorasDedicacion
    ) {}

    public record FilaReporteDesignacionDto(
            UUID designacionId,
            UUID solicitudId,
            String departamentoDenominacion,
            String periodoDenominacion,
            Integer periodoAnio,
            String estadoSolicitud,
            UUID docenteId,
            String docenteDni,
            String docenteApellido,
            String docenteNombre,
            String cargoNombre,
            String dedicacionNombre,
            int horasDedicacion,
            String tipoDesignacionNombre,
            int horasClases,
            int horasInvestigacion,
            int horasExtension,
            int horasGestion,
            int horasDireccionTesis,
            int horasOtras,
            int totalHorasDistribuidas,
            int horasSinDistribuir,
            boolean tieneAlertaHorasSinDistribuir,
            List<AsignacionCurricularPeriodoDto> asignaciones
    ) {}
}
