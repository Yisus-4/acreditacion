package com.undec.acreditacion.infrastructure.designacion.dto;

import java.util.List;

public record CatalogosDocentesDto(
        List<DepartamentoAcademicoDto> departamentos,
        List<CargoDocenteDto> cargos,
        List<DedicacionDocenteDto> dedicaciones,
        List<TipoDesignacionDocenteDto> tiposDesignacion,
        List<PeriodoAcademicoDto> periodos,
        List<MecanismoEvaluacionDocenteDto> mecanismosEvaluacion
) {
    public CatalogosDocentesDto(
            List<DepartamentoAcademicoDto> departamentos,
            List<CargoDocenteDto> cargos,
            List<DedicacionDocenteDto> dedicaciones,
            List<TipoDesignacionDocenteDto> tiposDesignacion,
            List<PeriodoAcademicoDto> periodos
    ) {
        this(departamentos, cargos, dedicaciones, tiposDesignacion, periodos, List.of());
    }
}
