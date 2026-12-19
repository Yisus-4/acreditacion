package com.undec.acreditacion.infrastructure.estructura.dto;

import java.util.List;
import java.util.UUID;

public record ActualizarCarreraRequest(
        String nombre,
        String sigla,
        String areaDisciplinaria,
        String modalidad,
        String estado,
        String tituloOtorgado,
        Integer duracionAnios,
        String descripcion,
        Boolean activo,
        List<UUID> sedesIds,
        UUID unidadAcademicaConeauId,
        Integer duracionMeses,
        String tipoCarrera,
        UUID tituloTroncalId,
        String tituloIntermedio,
        String nroResolucionMinisterial,
        Integer anioCreacion,
        Integer anioInicio
) {
    public ActualizarCarreraRequest(
            String nombre,
            String sigla,
            String areaDisciplinaria,
            String modalidad,
            String estado,
            String tituloOtorgado,
            Integer duracionAnios,
            String descripcion,
            Boolean activo,
            List<UUID> sedesIds
    ) {
        this(
                nombre,
                sigla,
                areaDisciplinaria,
                modalidad,
                estado,
                tituloOtorgado,
                duracionAnios,
                descripcion,
                activo,
                sedesIds,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null
        );
    }
}
