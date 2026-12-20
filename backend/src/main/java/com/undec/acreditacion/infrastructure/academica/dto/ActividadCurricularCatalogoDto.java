package com.undec.acreditacion.infrastructure.academica.dto;

import com.undec.acreditacion.infrastructure.estandares.dto.FichaEstandarActividadDto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ActividadCurricularCatalogoDto(
        UUID id,
        String codigo,
        String denominacion,
        String programaAnaliticoTexto,
        boolean activo,
        List<PlanAsociadoDto> planesAsociados,
        List<LaboratorioUsadoDto> laboratoriosQueUsa,
        Instant creadoEn,
        Instant actualizadoEn
) {
    public record PlanAsociadoDto(
            UUID actividadPlanId,
            UUID planEstudioId,
            String planNombre,
            UUID carreraId,
            String carreraNombre,
            String carreraSigla,
            String situacionCurricular,
            boolean esObligatoria,
            Integer numeroOrden,
            String grupo,
            String subgrupo,
            Integer horasReloj,
            Integer horasPresenciales,
            Integer horasNoPresenciales,
            Integer horasSemanales,
            String correlativas,
            UUID docenteResponsableId,
            String docenteResponsableNombre,
            String estadoDictado,
            FichaEstandarActividadDto fichaEstandar
    ) {}

    public record LaboratorioUsadoDto(
            UUID ambitoId,
            String origen,
            String denominacion,
            String tipoCategoria,
            String tipoAmbito,
            String inmuebleNombre,
            Integer capacidadAlumnos,
            String disponibilidadHoraria,
            boolean activo
    ) {}
}
