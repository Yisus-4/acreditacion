package com.undec.acreditacion.application.input;

import com.undec.acreditacion.domain.entities.EstadoCarrera;
import com.undec.acreditacion.domain.entities.ModalidadCarrera;
import com.undec.acreditacion.domain.entities.TipoCarrera;

import java.util.List;
import java.util.UUID;

public record RegistrarCarreraCommand(
        UUID unidadAcademicaId,
        String nombre,
        String sigla,
        String areaDisciplinaria,
        ModalidadCarrera modalidad,
        EstadoCarrera estado,
        String tituloOtorgado,
        Integer duracionAnios,
        String descripcion,
        List<UUID> sedesIds,
        UUID unidadAcademicaConeauId,
        Integer duracionMeses,
        TipoCarrera tipoCarrera,
        UUID tituloTroncalId,
        String tituloIntermedio,
        String nroResolucionMinisterial,
        Integer anioCreacion,
        Integer anioInicio
) {
    public RegistrarCarreraCommand(
            UUID unidadAcademicaId,
            String nombre,
            String sigla,
            String areaDisciplinaria,
            ModalidadCarrera modalidad,
            EstadoCarrera estado,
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
                TipoCarrera.GRADO,
                null,
                null,
                null,
                null,
                null
        );
    }
}
