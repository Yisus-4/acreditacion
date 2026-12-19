package com.undec.acreditacion.infrastructure.academica.service;

import com.undec.acreditacion.domain.entities.EstadoDictadoActividad;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.academica.dto.ActividadCurricularCatalogoDto;
import com.undec.acreditacion.infrastructure.academica.dto.GuardarActividadCatalogoRequest;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularCatalogoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.AmbitoPracticaJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoActividadCurricularJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularCatalogoRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularPlanRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAmbitoPracticaActividadMaestraRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEspacioFisicoActividadCurricularRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.TipoEspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.SincronizacionBidireccionalPlanService;
import com.undec.acreditacion.infrastructure.estandares.dto.FichaEstandarActividadDto;
import com.undec.acreditacion.infrastructure.estandares.dto.GuardarFichaEstandarRequest;
import com.undec.acreditacion.infrastructure.estandares.service.ActividadEstandarFichaService;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class ActividadCurricularCatalogoService {

    private static final Set<String> SITUACIONES_OBLIGATORIAS = Set.of(
            "OBLIGATORIA",
            "PPS",
            "PROYECTO_INTEGRADOR"
    );

    private static final Set<String> SITUACIONES_NO_OBLIGATORIAS = Set.of(
            "OPTATIVA",
            "ELECTIVA",
            "EXTRACURRICULAR"
    );

    private final SpringDataActividadCurricularCatalogoRepository catalogoRepository;
    private final SpringDataActividadCurricularPlanRepository asignaturaRepository;
    private final SpringDataPlanEstudioFt001Repository planRepository;
    private final SpringDataAmbitoPracticaActividadMaestraRepository ambitoActividadRepository;
    private final SpringDataEspacioFisicoActividadCurricularRepository espacioActividadRepository;
    private final ActividadEstandarFichaService fichaService;
    private final SincronizacionBidireccionalPlanService sincronizacionPlanService;

    @Autowired
    public ActividadCurricularCatalogoService(
            SpringDataActividadCurricularCatalogoRepository catalogoRepository,
            SpringDataActividadCurricularPlanRepository asignaturaRepository,
            SpringDataPlanEstudioFt001Repository planRepository,
            SpringDataAmbitoPracticaActividadMaestraRepository ambitoActividadRepository,
            SpringDataEspacioFisicoActividadCurricularRepository espacioActividadRepository,
            ActividadEstandarFichaService fichaService,
            SincronizacionBidireccionalPlanService sincronizacionPlanService
    ) {
        this.catalogoRepository = Objects.requireNonNull(catalogoRepository);
        this.asignaturaRepository = Objects.requireNonNull(asignaturaRepository);
        this.planRepository = Objects.requireNonNull(planRepository);
        this.ambitoActividadRepository = Objects.requireNonNull(ambitoActividadRepository);
        this.espacioActividadRepository = espacioActividadRepository;
        this.fichaService = Objects.requireNonNull(fichaService);
        this.sincronizacionPlanService = sincronizacionPlanService;
    }

    @Transactional(readOnly = true)
    public List<ActividadCurricularCatalogoDto> listar(UUID carreraId, UUID planEstudioId, String q) {
        List<ActividadCurricularCatalogoJpaEntity> catalogos =
                catalogoRepository.findByActivoTrueOrderByDenominacionAsc();
        if (catalogos.isEmpty()) {
            return List.of();
        }

        List<UUID> catalogoIds = catalogos.stream()
                .map(ActividadCurricularCatalogoJpaEntity::getId)
                .toList();
        Map<UUID, List<ActividadCurricularPlanJpaEntity>> linksByCatalogo =
                asignaturaRepository.findByActividadCatalogoIdIn(catalogoIds).stream()
                        .filter(this::esVinculoDePlanMaestro)
                        .collect(Collectors.groupingBy(a -> a.getActividadCatalogo().getId()));

        String queryNorm = q != null && !q.isBlank() ? q.trim().toLowerCase(Locale.ROOT) : null;

        List<ActividadCurricularCatalogoDto> result = new ArrayList<>();
        for (ActividadCurricularCatalogoJpaEntity cat : catalogos) {
            if (queryNorm != null && !coincideTexto(cat, queryNorm)) {
                continue;
            }
            List<ActividadCurricularPlanJpaEntity> links = linksByCatalogo.getOrDefault(cat.getId(), List.of());
            if (planEstudioId != null && links.stream().noneMatch(a -> planEstudioId.equals(a.getPlanEstudio().getId()))) {
                continue;
            }
            if (carreraId != null && links.stream().noneMatch(a -> a.getPlanEstudio().getCarrera() != null
                    && carreraId.equals(a.getPlanEstudio().getCarrera().getId()))) {
                continue;
            }
            result.add(toDto(cat, links, false));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public ActividadCurricularCatalogoDto obtenerDetalle(UUID catalogoId) {
        ActividadCurricularCatalogoJpaEntity cat = findCatalogoOrThrow(catalogoId);
        List<ActividadCurricularPlanJpaEntity> links = asignaturaRepository.findByActividadCatalogoId(catalogoId).stream()
                .filter(this::esVinculoDePlanMaestro)
                .toList();
        return toDto(cat, links, true);
    }

    public ActividadCurricularCatalogoDto crear(GuardarActividadCatalogoRequest req) {
        if (req == null) {
            throw new DomainValidationException("Los datos de la actividad curricular son obligatorios.");
        }
        String denominacion = requireDenominacion(req.denominacion());
        String codigo = trimToNull(req.codigo());
        String programa = trimToNull(req.programaAnaliticoTexto());

        List<GuardarActividadCatalogoRequest.PlanVinculoRequest> vinculosReq = validarYNormalizarVinculos(req.planesAsociados());

        Instant now = Instant.now();
        ActividadCurricularCatalogoJpaEntity cat = new ActividadCurricularCatalogoJpaEntity();
        cat.setId(UUID.randomUUID());
        cat.setCodigo(codigo);
        cat.setDenominacion(denominacion);
        cat.setProgramaAnaliticoTexto(programa);
        cat.setActivo(req.activo() != null ? req.activo() : true);
        cat.setCreadoEn(now);
        cat.setActualizadoEn(now);
        cat = catalogoRepository.save(cat);

        List<ActividadCurricularPlanJpaEntity> linksCreados = new ArrayList<>();
        for (GuardarActividadCatalogoRequest.PlanVinculoRequest v : vinculosReq) {
            PlanEstudioFt001JpaEntity plan = requireMasterPlan(v.planEstudioId());
            String situacion = normalizarSituacionCurricular(v.situacionCurricular(), true);
            ActividadCurricularPlanJpaEntity nueva = crearVinculoPlan(cat, plan, v, situacion, now);
            nueva = asignaturaRepository.save(nueva);
            if (sincronizacionPlanService != null) {
                sincronizacionPlanService.propagarCreacionAsignatura(plan, nueva);
            }
            linksCreados.add(nueva);
        }

        return toDto(cat, linksCreados, true);
    }

    public ActividadCurricularCatalogoDto actualizar(UUID catalogoId, GuardarActividadCatalogoRequest req) {
        if (req == null) {
            throw new DomainValidationException("Los datos de la actividad curricular son obligatorios.");
        }
        ActividadCurricularCatalogoJpaEntity cat = findCatalogoOrThrow(catalogoId);
        String denominacion = requireDenominacion(req.denominacion());
        String codigo = trimToNull(req.codigo());

        cat.setCodigo(codigo);
        cat.setDenominacion(denominacion);
        cat.setProgramaAnaliticoTexto(trimToNull(req.programaAnaliticoTexto()));
        if (req.activo() != null) {
            cat.setActivo(req.activo());
        }
        cat.setActualizadoEn(Instant.now());
        cat = catalogoRepository.save(cat);

        List<ActividadCurricularPlanJpaEntity> existentes = asignaturaRepository.findByActividadCatalogoId(catalogoId).stream()
                .filter(this::esVinculoDePlanMaestro)
                .toList();

        if (req.planesAsociados() == null) {
            for (ActividadCurricularPlanJpaEntity asig : existentes) {
                asig.setCodigo(cat.getCodigo());
                asig.setNombre(cat.getDenominacion());
                ActividadCurricularPlanJpaEntity saved = asignaturaRepository.save(asig);
                if (sincronizacionPlanService != null) {
                    sincronizacionPlanService.propagarActualizacionAsignatura(saved.getPlanEstudio(), saved);
                }
            }
            return toDto(cat, existentes, true);
        }

        List<GuardarActividadCatalogoRequest.PlanVinculoRequest> vinculosReq = validarYNormalizarVinculos(req.planesAsociados());
        Map<UUID, ActividadCurricularPlanJpaEntity> existentesByPlanId = new LinkedHashMap<>();
        for (ActividadCurricularPlanJpaEntity a : existentes) {
            existentesByPlanId.put(a.getPlanEstudio().getId(), a);
        }

        Set<UUID> planIdsDeseados = new LinkedHashSet<>();
        List<ActividadCurricularPlanJpaEntity> linksFinales = new ArrayList<>();
        Instant now = Instant.now();

        for (GuardarActividadCatalogoRequest.PlanVinculoRequest v : vinculosReq) {
            planIdsDeseados.add(v.planEstudioId());
            ActividadCurricularPlanJpaEntity existente = existentesByPlanId.get(v.planEstudioId());
            if (existente != null) {
                existente.setCodigo(cat.getCodigo());
                existente.setNombre(cat.getDenominacion());
                String situacion = normalizarSituacionCurricular(v.situacionCurricular(), false);
                if (situacion != null) {
                    existente.setSituacionCurricular(situacion);
                    existente.setEsObligatoria(esSituacionObligatoria(situacion));
                }
                if (v.numeroOrden() != null) {
                    existente.setNumeroOrden(v.numeroOrden());
                }
                if (v.grupo() != null) {
                    existente.setGrupo(trimToNull(v.grupo()));
                }
                if (v.subgrupo() != null) {
                    existente.setSubgrupo(trimToNull(v.subgrupo()));
                }
                if (v.horasReloj() != null) {
                    existente.setHorasReloj(v.horasReloj());
                }
                if (v.horasPresenciales() != null) {
                    existente.setHorasPresenciales(v.horasPresenciales());
                }
                if (v.horasNoPresenciales() != null) {
                    existente.setHorasNoPresenciales(v.horasNoPresenciales());
                }
                if (v.horasSemanales() != null) {
                    existente.setHorasSemanales(v.horasSemanales());
                }
                if (v.correlativas() != null) {
                    existente.setCorrelativas(trimToNull(v.correlativas()));
                }
                if (v.estadoDictado() != null && !v.estadoDictado().isBlank()) {
                    existente.setEstadoDictado(parseEstadoDictado(v.estadoDictado()));
                }
                ActividadCurricularPlanJpaEntity saved = asignaturaRepository.save(existente);
                if (sincronizacionPlanService != null) {
                    sincronizacionPlanService.propagarActualizacionAsignatura(saved.getPlanEstudio(), saved);
                }
                linksFinales.add(saved);
            } else {
                PlanEstudioFt001JpaEntity plan = requireMasterPlan(v.planEstudioId());
                String situacion = normalizarSituacionCurricular(v.situacionCurricular(), true);
                ActividadCurricularPlanJpaEntity nueva = crearVinculoPlan(cat, plan, v, situacion, now);
                nueva = asignaturaRepository.save(nueva);
                if (sincronizacionPlanService != null) {
                    sincronizacionPlanService.propagarCreacionAsignatura(plan, nueva);
                }
                linksFinales.add(nueva);
            }
        }

        for (ActividadCurricularPlanJpaEntity prev : existentes) {
            UUID prevPlanId = prev.getPlanEstudio().getId();
            if (!planIdsDeseados.contains(prevPlanId)) {
                PlanEstudioFt001JpaEntity prevPlan = prev.getPlanEstudio();
                if (sincronizacionPlanService != null) {
                    sincronizacionPlanService.propagarEliminacionAsignatura(prevPlan, prev);
                }
                asignaturaRepository.delete(prev);
            }
        }

        return toDto(cat, linksFinales, true);
    }

    public FichaEstandarActividadDto guardarFichaPorPlan(
            UUID catalogoId,
            UUID planEstudioId,
            GuardarFichaEstandarRequest req
    ) {
        findCatalogoOrThrow(catalogoId);
        ActividadCurricularPlanJpaEntity asig = asignaturaRepository
                .findByActividadCatalogoIdAndPlanEstudioId(catalogoId, planEstudioId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "La actividad curricular " + catalogoId + " no está asociada al plan de estudio " + planEstudioId));
        return fichaService.guardarFicha(planEstudioId, asig.getId(), req);
    }

    private ActividadCurricularPlanJpaEntity crearVinculoPlan(
            ActividadCurricularCatalogoJpaEntity cat,
            PlanEstudioFt001JpaEntity plan,
            GuardarActividadCatalogoRequest.PlanVinculoRequest v,
            String situacion,
            Instant now
    ) {
        ActividadCurricularPlanJpaEntity a = new ActividadCurricularPlanJpaEntity();
        a.setId(UUID.randomUUID());
        a.setPlanEstudio(plan);
        a.setActividadCatalogo(cat);
        a.setCodigo(cat.getCodigo());
        a.setNombre(cat.getDenominacion());
        a.setSituacionCurricular(situacion);
        a.setEsObligatoria(esSituacionObligatoria(situacion));

        Integer orden = v.numeroOrden();
        if (orden == null) {
            Integer maxOrden = asignaturaRepository.findMaxNumeroOrdenByPlanEstudioId(plan.getId());
            orden = (maxOrden != null ? maxOrden : 0) + 1;
        }
        a.setNumeroOrden(orden);
        a.setGrupo(trimToNull(v.grupo()));
        a.setSubgrupo(trimToNull(v.subgrupo()));
        a.setHorasReloj(v.horasReloj());
        a.setHorasPresenciales(v.horasPresenciales());
        a.setHorasNoPresenciales(v.horasNoPresenciales());
        a.setHorasSemanales(v.horasSemanales());
        a.setCorrelativas(trimToNull(v.correlativas()));
        a.setEstadoDictado(v.estadoDictado() != null && !v.estadoDictado().isBlank()
                ? parseEstadoDictado(v.estadoDictado())
                : EstadoDictadoActividad.ACTIVA);
        a.setCreadoEn(now);
        return a;
    }

    private ActividadCurricularCatalogoDto toDto(
            ActividadCurricularCatalogoJpaEntity cat,
            List<ActividadCurricularPlanJpaEntity> links,
            boolean incluirFicha
    ) {
        List<ActividadCurricularPlanJpaEntity> orderedLinks = links.stream()
                .sorted(Comparator
                        .comparing((ActividadCurricularPlanJpaEntity a) -> a.getPlanEstudio() != null && a.getPlanEstudio().getCarrera() != null
                                ? safeStr(a.getPlanEstudio().getCarrera().getNombre()) : "", String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(a -> a.getPlanEstudio() != null
                                ? safeStr(a.getPlanEstudio().getNombrePlan()) : "", String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(a -> a.getNumeroOrden() != null ? a.getNumeroOrden() : Integer.MAX_VALUE))
                .toList();

        List<ActividadCurricularCatalogoDto.PlanAsociadoDto> planesDtos = new ArrayList<>();
        for (ActividadCurricularPlanJpaEntity asig : orderedLinks) {
            PlanEstudioFt001JpaEntity plan = asig.getPlanEstudio();
            CarreraJpaEntity carrera = plan != null ? plan.getCarrera() : null;
            FichaEstandarActividadDto ficha = null;
            if (incluirFicha && plan != null && plan.getEstandar() != null) {
                ficha = fichaService.obtenerFicha(plan.getId(), asig.getId());
            }
            planesDtos.add(new ActividadCurricularCatalogoDto.PlanAsociadoDto(
                    asig.getId(),
                    plan != null ? plan.getId() : null,
                    plan != null ? plan.getNombrePlan() : null,
                    carrera != null ? carrera.getId() : null,
                    carrera != null ? carrera.getNombre() : null,
                    carrera != null ? carrera.getSigla() : null,
                    asig.getSituacionCurricular(),
                    Boolean.TRUE.equals(asig.getEsObligatoria()),
                    asig.getNumeroOrden(),
                    asig.getGrupo(),
                    asig.getSubgrupo(),
                    asig.getHorasReloj(),
                    asig.getHorasPresenciales(),
                    asig.getHorasNoPresenciales(),
                    asig.getHorasSemanales(),
                    asig.getCorrelativas(),
                    asig.getDocenteResponsableId(),
                    asig.getDocenteResponsableNombre(),
                    asig.getEstadoDictado().name(),
                    ficha
            ));
        }

        List<ActividadCurricularCatalogoDto.LaboratorioUsadoDto> laboratorios = buildLaboratoriosQueUsa(orderedLinks);

        return new ActividadCurricularCatalogoDto(
                cat.getId(),
                cat.getCodigo(),
                cat.getDenominacion(),
                cat.getProgramaAnaliticoTexto(),
                Boolean.TRUE.equals(cat.getActivo()),
                planesDtos,
                laboratorios,
                cat.getCreadoEn(),
                cat.getActualizadoEn()
        );
    }

    private List<ActividadCurricularCatalogoDto.LaboratorioUsadoDto> buildLaboratoriosQueUsa(
            List<ActividadCurricularPlanJpaEntity> links
    ) {
        if (links == null || links.isEmpty()) {
            return List.of();
        }
        Map<UUID, ActividadCurricularCatalogoDto.LaboratorioUsadoDto> ambitosDeduplicados = new LinkedHashMap<>();
        Map<UUID, ActividadCurricularCatalogoDto.LaboratorioUsadoDto> espaciosDeduplicados = new LinkedHashMap<>();

        for (ActividadCurricularPlanJpaEntity asig : links) {
            if (asig == null || asig.getId() == null) {
                continue;
            }
            List<AmbitoPracticaJpaEntity> ambitos = ambitoActividadRepository
                    .findAmbitosActivosByActividadCurricularId(asig.getId());
            if (ambitos != null) {
                for (AmbitoPracticaJpaEntity ambito : ambitos) {
                    if (ambito == null || ambito.getId() == null || !Boolean.TRUE.equals(ambito.getActivo())) {
                        continue;
                    }
                    String inmuebleNombre = ambito.getInmueble() != null
                            ? ambito.getInmueble().getNombre()
                            : ambito.getInmuebleNombreReferencia();
                    ambitosDeduplicados.putIfAbsent(ambito.getId(),
                            new ActividadCurricularCatalogoDto.LaboratorioUsadoDto(
                                    ambito.getId(),
                                    "AMBITO_PRACTICA",
                                    ambito.getDenominacion(),
                                    ambito.getTipoCategoria(),
                                    ambito.getTipoAmbito(),
                                    inmuebleNombre,
                                    ambito.getCapacidadAlumnos(),
                                    ambito.getDisponibilidadHoraria(),
                                    true
                            ));
                }
            }

            if (espacioActividadRepository != null) {
                List<EspacioFisicoActividadCurricularJpaEntity> espLinks =
                        espacioActividadRepository.findByActividadCurricularId(asig.getId());
                if (espLinks != null) {
                    for (EspacioFisicoActividadCurricularJpaEntity link : espLinks) {
                        EspacioFisicoJpaEntity esp = link != null ? link.getEspacioFisico() : null;
                        if (esp == null || esp.getId() == null || !Boolean.TRUE.equals(esp.getActivo())) {
                            continue;
                        }
                        if (!esTipoLaboratorio(esp)) {
                            continue;
                        }
                        String inmuebleNombre = esp.getInmueble() != null ? esp.getInmueble().getNombre() : null;
                        String tipoDenom = esp.getTipoEspacio() != null ? esp.getTipoEspacio().getDenominacion() : null;
                        espaciosDeduplicados.putIfAbsent(esp.getId(),
                                new ActividadCurricularCatalogoDto.LaboratorioUsadoDto(
                                        esp.getId(),
                                        "ESPACIO_FISICO",
                                        esp.getDenominacion(),
                                        "ESPACIO_FISICO",
                                        tipoDenom,
                                        inmuebleNombre,
                                        esp.getCapacidadEstudiantes(),
                                        null,
                                        true
                                ));
                    }
                }
            }
        }

        List<ActividadCurricularCatalogoDto.LaboratorioUsadoDto> result = new ArrayList<>();
        result.addAll(ambitosDeduplicados.values());
        result.addAll(espaciosDeduplicados.values());
        return result;
    }

    private boolean esTipoLaboratorio(EspacioFisicoJpaEntity esp) {
        TipoEspacioFisicoJpaEntity tipo = esp.getTipoEspacio();
        if (tipo == null) {
            return false;
        }
        String codigo = safeStr(tipo.getCodigo()).toUpperCase(Locale.ROOT);
        String denom = safeStr(tipo.getDenominacion()).toUpperCase(Locale.ROOT);
        return codigo.contains("LAB") || denom.contains("LABORATORIO");
    }

    private List<GuardarActividadCatalogoRequest.PlanVinculoRequest> validarYNormalizarVinculos(
            List<GuardarActividadCatalogoRequest.PlanVinculoRequest> raw
    ) {
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        Set<UUID> seen = new HashSet<>();
        List<GuardarActividadCatalogoRequest.PlanVinculoRequest> result = new ArrayList<>();
        for (GuardarActividadCatalogoRequest.PlanVinculoRequest v : raw) {
            if (v == null || v.planEstudioId() == null) {
                throw new DomainValidationException("Cada vínculo de plan debe indicar un planEstudioId válido.");
            }
            if (!seen.add(v.planEstudioId())) {
                throw new DomainValidationException(
                        "No se puede asociar la misma actividad curricular dos veces al mismo plan de estudio.");
            }
            if (v.situacionCurricular() != null && !v.situacionCurricular().isBlank()) {
                normalizarSituacionCurricular(v.situacionCurricular(), false);
            }
            result.add(v);
        }
        return result;
    }

    private String normalizarSituacionCurricular(String raw, boolean defaultSiVacio) {
        if (raw == null || raw.isBlank()) {
            return defaultSiVacio ? "OBLIGATORIA" : null;
        }
        String norm = raw.trim().toUpperCase(Locale.ROOT);
        if (SITUACIONES_OBLIGATORIAS.contains(norm) || SITUACIONES_NO_OBLIGATORIAS.contains(norm)) {
            return norm;
        }
        throw new DomainValidationException(
                "Situación curricular inválida: '" + raw
                        + "'. Valores admitidos: OBLIGATORIA, OPTATIVA, ELECTIVA, PPS, PROYECTO_INTEGRADOR, EXTRACURRICULAR.");
    }

    private boolean esSituacionObligatoria(String situacion) {
        return SITUACIONES_OBLIGATORIAS.contains(situacion);
    }

    private EstadoDictadoActividad parseEstadoDictado(String raw) {
        try {
            return EstadoDictadoActividad.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new DomainValidationException("Estado de dictado inválido: '" + raw + "'.");
        }
    }

    private ActividadCurricularCatalogoJpaEntity findCatalogoOrThrow(UUID catalogoId) {
        return catalogoRepository.findById(catalogoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró la actividad curricular del catálogo ID: " + catalogoId));
    }

    private PlanEstudioFt001JpaEntity requireMasterPlan(UUID planEstudioId) {
        PlanEstudioFt001JpaEntity plan = planRepository.findById(planEstudioId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró el plan de estudio ID: " + planEstudioId));
        if (!Boolean.TRUE.equals(plan.getEsMaestro())) {
            throw new DomainValidationException(
                    "Solo se pueden asociar actividades curriculares del catálogo a planes de estudio maestros.");
        }
        return plan;
    }

    private boolean esVinculoDePlanMaestro(ActividadCurricularPlanJpaEntity asig) {
        return asig != null
                && asig.getActividadCatalogo() != null
                && asig.getPlanEstudio() != null
                && Boolean.TRUE.equals(asig.getPlanEstudio().getEsMaestro());
    }

    private boolean coincideTexto(ActividadCurricularCatalogoJpaEntity cat, String queryLower) {
        return safeStr(cat.getCodigo()).toLowerCase(Locale.ROOT).contains(queryLower)
                || safeStr(cat.getDenominacion()).toLowerCase(Locale.ROOT).contains(queryLower)
                || safeStr(cat.getProgramaAnaliticoTexto()).toLowerCase(Locale.ROOT).contains(queryLower);
    }

    private String requireDenominacion(String raw) {
        String trimmed = trimToNull(raw);
        if (trimmed == null) {
            throw new DomainValidationException("La denominación de la actividad curricular es obligatoria.");
        }
        return trimmed;
    }

    private String trimToNull(String val) {
        if (val == null || val.isBlank()) {
            return null;
        }
        return val.trim();
    }

    private String safeStr(String val) {
        return val != null ? val : "";
    }
}
