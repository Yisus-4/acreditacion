package com.undec.acreditacion.infrastructure.estructura.dto;

import java.util.List;
import java.util.UUID;

public record RegistrarCarreraRequest(
        UUID unidadAcademicaId,
        String nombre,
        String sigla,
        String areaDisciplinaria,
        String modalidad,
        String estado,
        String tituloOtorgado,
        Integer duracionAnios,
        String descripcion,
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
    public RegistrarCarreraRequest(
            UUID unidadAcademicaId,
            String nombre,
            String sigla,
            String areaDisciplinaria,
            String modalidad,
            String estado,
            String tituloOtorgado,
            Integer duracionAnios,
            String descripcion,
            List<UUID> sedesIds
    ) {
        this(
                unidadAcademicaId,
                nombre,
                sigla,
                areaDisciplinaria,
                modalidad,
                estado,
                tituloOtorgado,
                duracionAnios,
                descripcion,
                sedesIds,
                null,
                0,
                "GRADO",
                null,
                null,
                null,
                null,
                null
        );
    }
}
