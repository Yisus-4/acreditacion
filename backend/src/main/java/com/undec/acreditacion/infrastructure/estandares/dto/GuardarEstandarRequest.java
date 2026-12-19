package com.undec.acreditacion.infrastructure.estandares.dto;

import com.undec.acreditacion.domain.entities.EstadoVigenciaEstandar;
import com.undec.acreditacion.domain.entities.ModoSeccion311;
import com.undec.acreditacion.domain.entities.ModoSeccion312;
import com.undec.acreditacion.domain.entities.TipoEvaluacionEstandar22;
import com.undec.acreditacion.domain.entities.TipoSeccionCargaHoraria;
import com.undec.acreditacion.domain.entities.TipoSeccionEstandar22;

import java.util.List;
import java.util.UUID;

public record GuardarEstandarRequest(
        UUID carreraId,
        String nombre,
        String resolucionMinisterial,
        String descripcion,
        Integer anioVigencia,
        EstadoVigenciaEstandar estadoVigencia,
        TipoSeccionEstandar22 tipoSeccion22,
        TipoEvaluacionEstandar22 tipoEvaluacion22,
        String instrucciones22,
        String observaciones,
        Integer duracionMinimaAnios,
        Boolean ccbOrganizadosPorGrupos,
        Boolean desarrollaCompetencias22,
        Boolean agrupaCompetencias22,
        Boolean practicaDistribuidaEnGrupos,
        Boolean habilitar311,
        ModoSeccion311 modo311,
        Integer horasMinimasTotal311,
        Boolean habilitar312,
        ModoSeccion312 modo312,
        Integer horasMinimasTotal312,
        List<GrupoCcb21Request> gruposCcb21,
        List<FormaEvaluacion22Request> formasEvaluacion22,
        List<EscalaItemRequest> escalas,
        List<Grupo22Request> grupos22,
        List<GrupoPractica24Request> gruposPractica24,
        List<AreaCargaHorariaRequest> areasCargaHoraria
) {
    /**
     * Constructor legacy (V47) sin los anexos 2.1, formas 2.2 ni grupos 2.4.
     */
    public GuardarEstandarRequest(
            UUID carreraId,
            String nombre,
            String resolucionMinisterial,
            Integer anioVigencia,
            EstadoVigenciaEstandar estadoVigencia,
            TipoSeccionEstandar22 tipoSeccion22,
            TipoEvaluacionEstandar22 tipoEvaluacion22,
            String instrucciones22,
            String observaciones,
            Boolean habilitar311,
            ModoSeccion311 modo311,
            Integer horasMinimasTotal311,
            Boolean habilitar312,
            ModoSeccion312 modo312,
            Integer horasMinimasTotal312,
            List<EscalaItemRequest> escalas,
            List<Grupo22Request> grupos22,
            List<AreaCargaHorariaRequest> areasCargaHoraria
    ) {
        this(
                carreraId,
                nombre,
                resolucionMinisterial,
                null,
                anioVigencia,
                estadoVigencia,
                tipoSeccion22,
                tipoEvaluacion22,
                instrucciones22,
                observaciones,
                null,
                false,
                tipoSeccion22 != TipoSeccionEstandar22.NINGUNA,
                true,
                false,
                habilitar311,
                modo311,
                horasMinimasTotal311,
                habilitar312,
                modo312,
                horasMinimasTotal312,
                List.of(),
                List.of(),
                escalas,
                grupos22,
                List.of(),
                areasCargaHoraria
        );
    }

    /**
     * Constructor legacy (V44) sin configuración de modos ni horas mínimas de Sección 3.
     */
    public GuardarEstandarRequest(
            UUID carreraId,
            String nombre,
            String resolucionMinisterial,
            Integer anioVigencia,
            EstadoVigenciaEstandar estadoVigencia,
            TipoSeccionEstandar22 tipoSeccion22,
            TipoEvaluacionEstandar22 tipoEvaluacion22,
            String instrucciones22,
            String observaciones,
            List<EscalaItemRequest> escalas,
            List<Grupo22Request> grupos22,
            List<AreaCargaHorariaRequest> areasCargaHoraria
    ) {
        this(
                carreraId,
                nombre,
                resolucionMinisterial,
                anioVigencia,
                estadoVigencia,
                tipoSeccion22,
                tipoEvaluacion22,
                instrucciones22,
                observaciones,
                true,
                tipoSeccion22 == TipoSeccionEstandar22.EJES
                        ? ModoSeccion311.BLOQUES_CURRICULARES
                        : ModoSeccion311.AREAS_TEMATICAS,
                null,
                true,
                tipoSeccion22 == TipoSeccionEstandar22.EJES
                        ? ModoSeccion312.MODALIDADES_PRACTICAS
                        : ModoSeccion312.AREAS_PRACTICAS,
                null,
                escalas,
                grupos22,
                areasCargaHoraria
        );
    }

    public record ItemCcb21Request(
            Integer orden,
            String codigo,
            String titulo,
            String descripcion
    ) {}

    public record GrupoCcb21Request(
            Integer orden,
            String codigo,
            String titulo,
            String descripcion,
            Integer horasMinimasCarrera,
            Boolean habilitado,
            List<ItemCcb21Request> items
    ) {
        public GrupoCcb21Request(
                Integer orden,
                String codigo,
                String titulo,
                String descripcion,
                Integer horasMinimasCarrera,
                List<ItemCcb21Request> items
        ) {
            this(orden, codigo, titulo, descripcion, horasMinimasCarrera, true, items);
        }
    }

    public record FormaEvaluacion22Request(
            Integer orden,
            String codigo,
            String nombre,
            String descripcion,
            List<EscalaItemRequest> escalas
    ) {}

    public record EscalaItemRequest(
            Integer orden,
            String codigo,
            String etiqueta,
            String descripcionReferencia,
            Boolean esValorPorDefecto,
            String formaEvaluacionCodigo
    ) {
        public EscalaItemRequest(
                Integer orden,
                String codigo,
                String etiqueta,
                String descripcionReferencia,
                Boolean esValorPorDefecto
        ) {
            this(orden, codigo, etiqueta, descripcionReferencia, esValorPorDefecto, null);
        }
    }

    public record Item22Request(
            Integer orden,
            String enunciado,
            UUID formaEvaluacionId,
            String formaEvaluacionCodigo
    ) {
        public Item22Request(
                Integer orden,
                String enunciado
        ) {
            this(orden, enunciado, null, null);
        }
    }

    public record Grupo22Request(
            Integer orden,
            String codigo,
            String titulo,
            String descripcion,
            Boolean habilitado,
            List<Item22Request> items
    ) {}

    public record GrupoPractica24Request(
            Integer orden,
            String codigo,
            String titulo,
            String descripcion,
            Boolean habilitado,
            List<AreaCargaHorariaRequest> items
    ) {
        public GrupoPractica24Request(
                Integer orden,
                String codigo,
                String titulo,
                String descripcion,
                List<AreaCargaHorariaRequest> items
        ) {
            this(orden, codigo, titulo, descripcion, true, items);
        }
    }

    public record AreaCargaHorariaRequest(
            TipoSeccionCargaHoraria tipoSeccion,
            Integer orden,
            String codigo,
            String nombre,
            String etiquetaPractica,
            Boolean habilitada,
            Integer horasMinimasCarrera
    ) {
        public AreaCargaHorariaRequest(
                TipoSeccionCargaHoraria tipoSeccion,
                Integer orden,
                String codigo,
                String nombre,
                String etiquetaPractica,
                Boolean habilitada
        ) {
            this(tipoSeccion, orden, codigo, nombre, etiquetaPractica, habilitada, null);
        }

        public AreaCargaHorariaRequest(
                Integer orden,
                String codigo,
                String nombre,
                String etiquetaPractica,
                Boolean habilitada
        ) {
            this(TipoSeccionCargaHoraria.CARGA_TOTAL_311, orden, codigo, nombre, etiquetaPractica, habilitada, null);
        }
    }
}
