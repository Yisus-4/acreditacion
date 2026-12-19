package com.undec.acreditacion.infrastructure.estructura.dto;

import com.undec.acreditacion.domain.entities.Carrera;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CarreraResponse(
        UUID id,
        UUID unidadAcademicaId,
        String nombre,
        String sigla,
        String descripcion,
        String nivel,
        String areaDisciplinaria,
        String modalidad,
        String estado,
        String tituloOtorgado,
        Integer duracionAnios,
        boolean activo,
        List<UUID> sedesIds,
        Instant creadoEn,
        Instant actualizadoEn,
        UUID unidadAcademicaConeauId,
        String unidadAcademicaConeauNombre,
        UUID escuelaId,
        Integer duracionMeses,
        String tipoCarrera,
        UUID tituloTroncalId,
        String tituloTroncalNombre,
        String tituloIntermedio,
        String nroResolucionMinisterial,
        Integer anioCreacion,
        Integer anioInicio
) {
    public CarreraResponse(
            UUID id,
            UUID unidadAcademicaId,
            String nombre,
            String sigla,
            String descripcion,
            String nivel,
            String areaDisciplinaria,
            String modalidad,
            String estado,
            String tituloOtorgado,
            Integer duracionAnios,
            boolean activo,
            List<UUID> sedesIds,
            Instant creadoEn,
            Instant actualizadoEn
    ) {
        this(
                id,
                unidadAcademicaId,
                nombre,
                sigla,
                descripcion,
                nivel,
                areaDisciplinaria,
                modalidad,
                estado,
                tituloOtorgado,
                duracionAnios,
                activo,
                sedesIds,
                creadoEn,
                actualizadoEn,
                null,
                null,
                unidadAcademicaId,
                0,
                nivel != null ? nivel : "GRADO",
                null,
                null,
                null,
                null,
                null,
                null
        );
    }

    public static CarreraResponse fromDomain(Carrera domain) {
        if (domain == null) return null;
        return new CarreraResponse(
                domain.getId(),
                domain.getUnidadAcademicaId(),
                domain.getNombre(),
                domain.getSigla(),
                domain.getDescripcion(),
                domain.getNivel(),
                domain.getAreaDisciplinaria(),
                domain.getModalidad().name(),
                domain.getEstado().name(),
                domain.getTituloOtorgado(),
                domain.getDuracionAnios(),
                domain.isActivo(),
                domain.getSedesIds(),
                domain.getCreadoEn(),
                domain.getActualizadoEn(),
                domain.getUnidadAcademicaConeauId(),
                domain.getUnidadAcademicaConeauNombre(),
                domain.getUnidadAcademicaId(),
                domain.getDuracionMeses() != null ? domain.getDuracionMeses() : 0,
                domain.getTipoCarrera() != null ? domain.getTipoCarrera().name() : domain.getNivel(),
                domain.getTituloTroncalId(),
                domain.getTituloTroncalNombre(),
                domain.getTituloIntermedio(),
                domain.getNroResolucionMinisterial(),
                domain.getAnioCreacion(),
                domain.getAnioInicio()
        );
    }
}
