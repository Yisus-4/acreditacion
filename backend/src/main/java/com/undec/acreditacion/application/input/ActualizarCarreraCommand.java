package com.undec.acreditacion.application.input;

import com.undec.acreditacion.domain.entities.EstadoCarrera;
import com.undec.acreditacion.domain.entities.ModalidadCarrera;
import com.undec.acreditacion.domain.entities.TipoCarrera;

import java.util.List;
import java.util.UUID;

public record ActualizarCarreraCommand(
        UUID id,
        String nombre,
        String sigla,
        String areaDisciplinaria,
        ModalidadCarrera modalidad,
        EstadoCarrera estado,
        String tituloOtorgado,
        Integer duracionAnios,
        String descripcion,
        Boolean activo,
        List<UUID> sedesIds,
        UUID unidadAcademicaConeauId,
        Integer duracionMeses,
        TipoCarrera tipoCarrera,
        UUID tituloTroncalId,
        String tituloIntermedio,
        String nroResolucionMinisterial,
        Integer anioCreacion,
        Integer anioInicio,
        boolean actualizarCamposConeau
) {
    public ActualizarCarreraCommand(
            UUID id,
            String nombre,
            String sigla,
            String areaDisciplinaria,
            ModalidadCarrera modalidad,
            EstadoCarrera estado,
            String tituloOtorgado,
            Integer duracionAnios,
            String descripcion,
            Boolean activo,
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
        this(
                id,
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
                unidadAcademicaConeauId,
                duracionMeses,
                tipoCarrera,
                tituloTroncalId,
                tituloIntermedio,
                nroResolucionMinisterial,
                anioCreacion,
                anioInicio,
                true
        );
    }

    public ActualizarCarreraCommand(
            UUID id,
            String nombre,
            String sigla,
            String areaDisciplinaria,
            ModalidadCarrera modalidad,
            EstadoCarrera estado,
            String tituloOtorgado,
            Integer duracionAnios,
            String descripcion,
            Boolean activo,
            List<UUID> sedesIds
    ) {
        this(
                id,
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
                null,
                false
        );
    }
}
