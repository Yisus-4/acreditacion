package com.undec.acreditacion.infrastructure.designacion.dto;

import java.util.List;
import java.util.UUID;

public record ComparacionPeriodosDesignacionDto(
        UUID periodoBaseId,
        String periodoBaseDenominacion,
        Integer periodoBaseAnio,
        UUID periodoComparadoId,
        String periodoComparadoDenominacion,
        Integer periodoComparadoAnio,
        int docentesBase,
        int docentesComparado,
        int horasDedicacionBase,
        int horasDedicacionComparado,
        int deltaHorasDedicacion,
        int horasClasesBase,
        int horasClasesComparado,
        int horasInvestigacionBase,
        int horasInvestigacionComparado,
        int horasExtensionBase,
        int horasExtensionComparado,
        int horasGestionBase,
        int horasGestionComparado,
        int horasTesisBase,
        int horasTesisComparado,
        int horasOtrasBase,
        int horasOtrasComparado,
        int cantidadAltas,
        int cantidadBajas,
        int cantidadModificados,
        int cantidadSinCambios,
        List<FilaComparacionDocenteDto> detallesDocentes
) {
    public record FilaComparacionDocenteDto(
            UUID docenteId,
            String docenteDni,
            String docenteApellido,
            String docenteNombre,
            String departamentoDenominacion,
            String estadoComparacion, // ALTA, BAJA, MODIFICADO, SIN_CAMBIOS
            String resumenBase,
            String resumenComparado,
            int horasBase,
            int horasComparado,
            int deltaHoras
    ) {}
}
