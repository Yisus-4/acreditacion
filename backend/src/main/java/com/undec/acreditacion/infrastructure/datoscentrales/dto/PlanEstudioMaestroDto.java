package com.undec.acreditacion.infrastructure.datoscentrales.dto;

import com.undec.acreditacion.domain.entities.EstadoVigenciaPlan;
import java.time.Instant;
import java.util.UUID;

public record PlanEstudioMaestroDto(
        UUID id,
        UUID carreraId,
        String carreraNombre,
        String carreraSigla,
        String nombrePlan,
        EstadoVigenciaPlan estadoVigencia,
        Boolean esMaestro,
        String codigoResolucion,
        Integer anioAprobacion,
        Integer anioInicio,
        Integer duracionAnios,
        Integer horasPresenciales,
        Integer horasNoPresenciales,
        Integer horasTotales,
        Integer horasOptativasMinimas,
        Boolean activo,
        int cantidadAsignaturas,
        Instant creadoEn,
        Instant actualizadoEn,
        UUID estandarId,
        String estandarNombre,
        String estandarResolucion,
        Integer duracionMeses,
        String orientacionesJson
) {
    public PlanEstudioMaestroDto(
            UUID id,
            UUID carreraId,
            String carreraNombre,
            String carreraSigla,
            String nombrePlan,
            EstadoVigenciaPlan estadoVigencia,
            Boolean esMaestro,
            String codigoResolucion,
            Integer anioAprobacion,
            Integer anioInicio,
            Integer duracionAnios,
            Integer horasPresenciales,
            Integer horasNoPresenciales,
            Integer horasTotales,
            Integer horasOptativasMinimas,
            Boolean activo,
            int cantidadAsignaturas,
            Instant creadoEn,
            Instant actualizadoEn
    ) {
        this(id, carreraId, carreraNombre, carreraSigla, nombrePlan, estadoVigencia, esMaestro,
                codigoResolucion, anioAprobacion, anioInicio, duracionAnios, horasPresenciales,
                horasNoPresenciales, horasTotales, horasOptativasMinimas, activo, cantidadAsignaturas,
                creadoEn, actualizadoEn, null, null, null, null, null);
    }

    public PlanEstudioMaestroDto(
            UUID id,
            UUID carreraId,
            String carreraNombre,
            String carreraSigla,
            String nombrePlan,
            EstadoVigenciaPlan estadoVigencia,
            Boolean esMaestro,
            String codigoResolucion,
            Integer anioAprobacion,
            Integer anioInicio,
            Integer duracionAnios,
            Integer horasPresenciales,
            Integer horasNoPresenciales,
            Integer horasTotales,
            Integer horasOptativasMinimas,
            Boolean activo,
            int cantidadAsignaturas,
            Instant creadoEn,
            Instant actualizadoEn,
            UUID estandarId,
            String estandarNombre,
            String estandarResolucion
    ) {
        this(id, carreraId, carreraNombre, carreraSigla, nombrePlan, estadoVigencia, esMaestro,
                codigoResolucion, anioAprobacion, anioInicio, duracionAnios, horasPresenciales,
                horasNoPresenciales, horasTotales, horasOptativasMinimas, activo, cantidadAsignaturas,
                creadoEn, actualizadoEn, estandarId, estandarNombre, estandarResolucion, null, null);
    }
}
