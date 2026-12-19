package com.undec.acreditacion.infrastructure.persistence.postgres;

import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.EstadoCarrera;
import com.undec.acreditacion.domain.entities.ModalidadCarrera;
import com.undec.acreditacion.domain.entities.SedeLocalizacion;
import com.undec.acreditacion.domain.entities.TipoCarrera;
import com.undec.acreditacion.domain.entities.UnidadAcademica;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class EstructuraAcademicaPersistenceMapper {

    public UnidadAcademica toDomain(UnidadAcademicaJpaEntity entity) {
        if (entity == null) {
            return null;
        }
        return UnidadAcademica.rehydrate(
                entity.getId(),
                entity.getInstitucion() != null ? entity.getInstitucion().getId() : null,
                entity.getNombre(),
                entity.getSigla(),
                entity.getDescripcion(),
                entity.isActivo(),
                entity.getCreadoEn(),
                entity.getActualizadoEn()
        );
    }

    public UnidadAcademicaJpaEntity toJpa(UnidadAcademica domain, InstitucionJpaEntity institucion) {
        if (domain == null) {
            return null;
        }
        UnidadAcademicaJpaEntity entity = new UnidadAcademicaJpaEntity();
        entity.setId(domain.getId());
        entity.setInstitucion(institucion);
        entity.setNombre(domain.getNombre());
        entity.setSigla(domain.getSigla());
        entity.setDescripcion(domain.getDescripcion());
        entity.setActivo(domain.isActivo());
        entity.setCreadoEn(domain.getCreadoEn());
        entity.setActualizadoEn(domain.getActualizadoEn());
        return entity;
    }

    public SedeLocalizacion toDomain(SedeLocalizacionJpaEntity entity) {
        if (entity == null) {
            return null;
        }
        UUID uaId = entity.getUnidadAcademica() != null ? entity.getUnidadAcademica().getId() : null;
        String uaDenom = entity.getUnidadAcademica() != null ? entity.getUnidadAcademica().getDenominacion() : null;
        return SedeLocalizacion.rehydrate(
                entity.getId(),
                entity.getInstitucion() != null ? entity.getInstitucion().getId() : null,
                uaId,
                uaDenom,
                entity.getNombre(),
                entity.getCalle(),
                entity.getNumero(),
                entity.getPiso(),
                entity.getCodigoPostal(),
                entity.getProvincia() != null ? entity.getProvincia().getId() : null,
                entity.getDepartamentoGeografico() != null ? entity.getDepartamentoGeografico().getId() : null,
                entity.getLocalidad() != null ? entity.getLocalidad().getId() : null,
                entity.isEsPropia(),
                entity.isActivo(),
                entity.getCreadoEn(),
                entity.getActualizadoEn()
        );
    }

    public SedeLocalizacionJpaEntity toJpa(SedeLocalizacion domain,
                                          InstitucionJpaEntity institucion,
                                          ProvinciaJpaEntity provincia,
                                          DepartamentoJpaEntity departamento,
                                          LocalidadJpaEntity localidad) {
        return toJpa(domain, institucion, provincia, departamento, localidad, null);
    }

    public SedeLocalizacionJpaEntity toJpa(SedeLocalizacion domain,
                                          InstitucionJpaEntity institucion,
                                          ProvinciaJpaEntity provincia,
                                          DepartamentoJpaEntity departamento,
                                          LocalidadJpaEntity localidad,
                                          UnidadAcademicaConeauJpaEntity unidadAcademica) {
        if (domain == null) {
            return null;
        }
        SedeLocalizacionJpaEntity entity = new SedeLocalizacionJpaEntity();
        entity.setId(domain.getId());
        entity.setInstitucion(institucion);
        entity.setUnidadAcademica(unidadAcademica);
        entity.setNombre(domain.getNombre());
        entity.setCalle(domain.getCalle());
        entity.setNumero(domain.getNumero());
        entity.setPiso(domain.getPiso());
        entity.setCodigoPostal(domain.getCodigoPostal());
        entity.setProvincia(provincia);
        entity.setDepartamentoGeografico(departamento);
        entity.setLocalidad(localidad);
        entity.setEsPropia(domain.isEsPropia());
        entity.setActivo(domain.isActivo());
        entity.setCreadoEn(domain.getCreadoEn());
        entity.setActualizadoEn(domain.getActualizadoEn());
        return entity;
    }

    public Carrera toDomain(CarreraJpaEntity entity) {
        if (entity == null) {
            return null;
        }
        List<java.util.UUID> sedesIds = entity.getSedes() != null
                ? entity.getSedes().stream().map(SedeLocalizacionJpaEntity::getId).toList()
                : Collections.emptyList();

        TipoCarrera tipoCarrera = resolverTipoCarrera(entity.getTipoCarrera(), entity.getNivel());

        return Carrera.rehydrateConeau(
                entity.getId(),
                entity.getUnidadAcademicaConeau() != null ? entity.getUnidadAcademicaConeau().getId() : null,
                entity.getUnidadAcademicaConeau() != null ? entity.getUnidadAcademicaConeau().getDenominacion() : null,
                entity.getUnidadAcademica() != null ? entity.getUnidadAcademica().getId() : null,
                entity.getNombre(),
                entity.getSigla(),
                tipoCarrera,
                entity.getAreaDisciplinaria(),
                ModalidadCarrera.valueOf(entity.getModalidad()),
                EstadoCarrera.valueOf(entity.getEstado()),
                entity.getTituloOtorgado(),
                entity.getTituloTroncal() != null ? entity.getTituloTroncal().getId() : null,
                entity.getTituloTroncal() != null ? entity.getTituloTroncal().getDenominacion() : null,
                entity.getTituloIntermedio(),
                entity.getNroResolucionMinisterial(),
                entity.getDuracionAnios(),
                entity.getDuracionMeses() != null ? entity.getDuracionMeses() : 0,
                entity.getAnioCreacion(),
                entity.getAnioInicio(),
                entity.getDescripcion(),
                entity.isActivo(),
                entity.getCreadoEn(),
                entity.getActualizadoEn(),
                sedesIds
        );
    }

    public CarreraJpaEntity toJpa(Carrera domain,
                                  UnidadAcademicaJpaEntity unidadAcademica,
                                  Set<SedeLocalizacionJpaEntity> sedes) {
        return toJpa(domain, unidadAcademica, sedes, null, null);
    }

    public CarreraJpaEntity toJpa(Carrera domain,
                                  UnidadAcademicaJpaEntity unidadAcademica,
                                  Set<SedeLocalizacionJpaEntity> sedes,
                                  UnidadAcademicaConeauJpaEntity unidadAcademicaConeau,
                                  CatalogoTituloTroncalJpaEntity tituloTroncal) {
        if (domain == null) {
            return null;
        }
        TipoCarrera tipoCarrera = domain.getTipoCarrera() != null ? domain.getTipoCarrera() : TipoCarrera.GRADO;
        CarreraJpaEntity entity = new CarreraJpaEntity();
        entity.setId(domain.getId());
        entity.setUnidadAcademicaConeau(unidadAcademicaConeau);
        entity.setUnidadAcademica(unidadAcademica);
        entity.setNombre(domain.getNombre());
        entity.setSigla(domain.getSigla());
        entity.setTipoCarrera(tipoCarrera.name());
        entity.setNivel(tipoCarrera.name());
        entity.setAreaDisciplinaria(domain.getAreaDisciplinaria());
        entity.setModalidad(domain.getModalidad().name());
        entity.setEstado(domain.getEstado().name());
        entity.setTituloOtorgado(domain.getTituloOtorgado());
        entity.setTituloTroncal(tituloTroncal);
        entity.setTituloIntermedio(domain.getTituloIntermedio());
        entity.setNroResolucionMinisterial(domain.getNroResolucionMinisterial());
        entity.setDuracionAnios(domain.getDuracionAnios());
        entity.setDuracionMeses(domain.getDuracionMeses() != null ? domain.getDuracionMeses() : 0);
        entity.setAnioCreacion(domain.getAnioCreacion());
        entity.setAnioInicio(domain.getAnioInicio());
        entity.setDescripcion(domain.getDescripcion());
        entity.setActivo(domain.isActivo());
        entity.setCreadoEn(domain.getCreadoEn());
        entity.setActualizadoEn(domain.getActualizadoEn());
        if (sedes != null) {
            entity.setSedes(sedes);
        }
        return entity;
    }

    private TipoCarrera resolverTipoCarrera(String tipoCarreraStr, String nivelStr) {
        String raw = tipoCarreraStr != null && !tipoCarreraStr.isBlank() ? tipoCarreraStr : nivelStr;
        if (raw == null || raw.isBlank()) {
            return TipoCarrera.GRADO;
        }
        try {
            return TipoCarrera.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return TipoCarrera.GRADO;
        }
    }
}
