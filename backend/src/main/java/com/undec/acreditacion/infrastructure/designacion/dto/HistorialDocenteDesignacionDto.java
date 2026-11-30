package com.undec.acreditacion.infrastructure.designacion.dto;

import com.undec.acreditacion.domain.entities.EstadoItemDesignacion;
import com.undec.acreditacion.domain.entities.EstadoSolicitudDesignacion;
import com.undec.acreditacion.domain.entities.TipoSolicitudDesignacion;

import java.util.List;
import java.util.UUID;

public record HistorialDocenteDesignacionDto(
        UUID designacionId,
        UUID solicitudId,
        UUID periodoAcademicoId,
        String periodoCodigo,
        String periodoDenominacion,
        Integer periodoAnio,
        UUID departamentoAcademicoId,
        String departamentoCodigo,
        String departamentoDenominacion,
        TipoSolicitudDesignacion tipoSolicitud,
        EstadoSolicitudDesignacion estadoSolicitud,
        EstadoItemDesignacion estadoItem,
        String cargoNombre,
        String dedicacionNombre,
        Integer horasDedicacion,
        String tipoDesignacionNombre,
        String nroDesignacionMapuche,
        Integer horasClases,
        Integer horasInvestigacion,
        Integer horasExtension,
        Integer horasGestion,
        Integer horasDireccionTesis,
        Integer horasOtras,
        int totalHorasDistribuidas,
        int horasSinDistribuir,
        boolean tieneAlertaHorasSinDistribuir,
        List<AsignacionCurricularPeriodoDto> asignaciones
) {}
