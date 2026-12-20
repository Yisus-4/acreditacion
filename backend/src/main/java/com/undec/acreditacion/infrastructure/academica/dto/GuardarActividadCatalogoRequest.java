package com.undec.acreditacion.infrastructure.academica.dto;

import java.util.List;
import java.util.UUID;

public record GuardarActividadCatalogoRequest(
        String codigo,
        String denominacion,
        String programaAnaliticoTexto,
        Boolean activo,
        List<PlanVinculoRequest> planesAsociados
) {
    public record PlanVinculoRequest(
            UUID planEstudioId,
            String situacionCurricular,
            Integer numeroOrden,
            String grupo,
            String subgrupo,
            Integer horasReloj,
            Integer horasPresenciales,
            Integer horasNoPresenciales,
            Integer horasSemanales,
            String correlativas,
            String estadoDictado
    ) {}
}
