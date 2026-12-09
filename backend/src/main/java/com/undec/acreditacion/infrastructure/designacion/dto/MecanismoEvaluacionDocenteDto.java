package com.undec.acreditacion.infrastructure.designacion.dto;

import java.util.UUID;

public record MecanismoEvaluacionDocenteDto(
        UUID id,
        String codigo,
        String nombre,
        String descripcion,
        Integer orden,
        boolean activo
) {}
