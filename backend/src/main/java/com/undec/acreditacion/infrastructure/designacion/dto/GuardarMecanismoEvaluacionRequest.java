package com.undec.acreditacion.infrastructure.designacion.dto;

public record GuardarMecanismoEvaluacionRequest(
        String codigo,
        String nombre,
        String descripcion,
        Integer orden,
        Boolean activo
) {}
