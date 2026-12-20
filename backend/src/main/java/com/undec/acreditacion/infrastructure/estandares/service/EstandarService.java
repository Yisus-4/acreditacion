package com.undec.acreditacion.infrastructure.estandares.service;

import com.undec.acreditacion.domain.entities.EstadoVigenciaEstandar;
import com.undec.acreditacion.domain.entities.ModoSeccion311;
import com.undec.acreditacion.domain.entities.ModoSeccion312;
import com.undec.acreditacion.domain.entities.TipoEvaluacionEstandar22;
import com.undec.acreditacion.domain.entities.TipoSeccionCargaHoraria;
import com.undec.acreditacion.domain.entities.TipoSeccionEstandar22;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.estandares.dto.CambiarVigenciaEstandarRequest;
import com.undec.acreditacion.infrastructure.estandares.dto.EstandarDetalleDto;
import com.undec.acreditacion.infrastructure.estandares.dto.EstandarResumenDto;
import com.undec.acreditacion.infrastructure.estandares.dto.GuardarEstandarRequest;
import com.undec.acreditacion.infrastructure.estandares.persistence.*;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCarreraRepository;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Transactional
public class EstandarService {

    private static final Pattern VERSION_SUFFIX_PATTERN = Pattern.compile("^(.*)\\s+\\(v(\\d+)\\)$");
    private static final String GRUPO_UNICO_CODIGO = "GRUPO_UNICO";
    private static final String GRUPO_UNICO_TITULO = "Grupo único";

    private final SpringDataEstandarRepository estandarRepository;
    private final SpringDataEstandarEscalaEvaluacionRepository escalaRepository;
    private final SpringDataEstandarGrupo22Repository grupoRepository;
    private final SpringDataEstandarItem22Repository itemRepository;
    private final SpringDataEstandarAreaCargaHorariaRepository areaRepository;
    private final SpringDataEstandarCcbGrupoRepository ccbGrupoRepository;
    private final SpringDataEstandarCcbItemRepository ccbItemRepository;
    private final SpringDataEstandarFormaEvaluacion22Repository formaEvaluacion22Repository;
    private final SpringDataEstandarPracticaGrupo24Repository practicaGrupo24Repository;
    private final SpringDataCarreraRepository carreraRepository;
    private final SpringDataPlanEstudioFt001Repository planRepository;
    private final AuthenticatedUserProvider authenticatedUserProvider;

    public EstandarService(
            SpringDataEstandarRepository estandarRepository,
            SpringDataEstandarEscalaEvaluacionRepository escalaRepository,
            SpringDataEstandarGrupo22Repository grupoRepository,
            SpringDataEstandarItem22Repository itemRepository,
            SpringDataEstandarAreaCargaHorariaRepository areaRepository,
            SpringDataCarreraRepository carreraRepository,
            SpringDataPlanEstudioFt001Repository planRepository
    ) {
        this(estandarRepository, escalaRepository, grupoRepository, itemRepository,
                areaRepository, carreraRepository, planRepository, null);
    }

    public EstandarService(
            SpringDataEstandarRepository estandarRepository,
            SpringDataEstandarEscalaEvaluacionRepository escalaRepository,
            SpringDataEstandarGrupo22Repository grupoRepository,
            SpringDataEstandarItem22Repository itemRepository,
            SpringDataEstandarAreaCargaHorariaRepository areaRepository,
            SpringDataCarreraRepository carreraRepository,
            SpringDataPlanEstudioFt001Repository planRepository,
            AuthenticatedUserProvider authenticatedUserProvider
    ) {
        this.estandarRepository = Objects.requireNonNull(estandarRepository);
        this.escalaRepository = Objects.requireNonNull(escalaRepository);
        this.grupoRepository = Objects.requireNonNull(grupoRepository);
        this.itemRepository = Objects.requireNonNull(itemRepository);
        this.areaRepository = Objects.requireNonNull(areaRepository);
        this.ccbGrupoRepository = null;
        this.ccbItemRepository = null;
        this.formaEvaluacion22Repository = null;
        this.practicaGrupo24Repository = null;
        this.carreraRepository = Objects.requireNonNull(carreraRepository);
        this.planRepository = Objects.requireNonNull(planRepository);
        this.authenticatedUserProvider = authenticatedUserProvider;
    }

    @Autowired
    public EstandarService(
            SpringDataEstandarRepository estandarRepository,
            SpringDataEstandarEscalaEvaluacionRepository escalaRepository,
            SpringDataEstandarGrupo22Repository grupoRepository,
            SpringDataEstandarItem22Repository itemRepository,
            SpringDataEstandarAreaCargaHorariaRepository areaRepository,
            SpringDataEstandarCcbGrupoRepository ccbGrupoRepository,
            SpringDataEstandarCcbItemRepository ccbItemRepository,
            SpringDataEstandarFormaEvaluacion22Repository formaEvaluacion22Repository,
            SpringDataEstandarPracticaGrupo24Repository practicaGrupo24Repository,
            SpringDataCarreraRepository carreraRepository,
            SpringDataPlanEstudioFt001Repository planRepository,
            AuthenticatedUserProvider authenticatedUserProvider
    ) {
        this.estandarRepository = Objects.requireNonNull(estandarRepository);
        this.escalaRepository = Objects.requireNonNull(escalaRepository);
        this.grupoRepository = Objects.requireNonNull(grupoRepository);
        this.itemRepository = Objects.requireNonNull(itemRepository);
        this.areaRepository = Objects.requireNonNull(areaRepository);
        this.ccbGrupoRepository = Objects.requireNonNull(ccbGrupoRepository);
        this.ccbItemRepository = Objects.requireNonNull(ccbItemRepository);
        this.formaEvaluacion22Repository = Objects.requireNonNull(formaEvaluacion22Repository);
        this.practicaGrupo24Repository = Objects.requireNonNull(practicaGrupo24Repository);
        this.carreraRepository = Objects.requireNonNull(carreraRepository);
        this.planRepository = Objects.requireNonNull(planRepository);
        this.authenticatedUserProvider = authenticatedUserProvider;
    }

    @Transactional(readOnly = true)
    public List<EstandarResumenDto> listar(UUID carreraId, EstadoVigenciaEstandar estadoVigencia) {
        List<EstandarJpaEntity> entidades;
        if (carreraId != null) {
            entidades = estandarRepository.findByCarreraIdOrderByActualizadoEnDesc(carreraId);
            if (estadoVigencia != null) {
                entidades = entidades.stream()
                        .filter(e -> e.getEstadoVigencia() == estadoVigencia)
                        .toList();
            }
        } else if (estadoVigencia != null) {
            entidades = estandarRepository.findByEstadoVigenciaOrderByActualizadoEnDesc(estadoVigencia);
        } else {
            entidades = estandarRepository.findAllByOrderByActualizadoEnDesc();
        }

        UUID uaDirectorFiltro = resolverUaSiSoloDirectorEscuela();
        if (uaDirectorFiltro != null) {
            entidades = entidades.stream()
                    .filter(e -> e.getCarrera() != null
                            && e.getCarrera().getUnidadAcademica() != null
                            && uaDirectorFiltro.equals(e.getCarrera().getUnidadAcademica().getId()))
                    .toList();
        }

        return entidades.stream().map(this::toResumenDto).toList();
    }

    @Transactional(readOnly = true)
    public EstandarDetalleDto obtenerDetalle(UUID id) {
        EstandarJpaEntity estandar = estandarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el estándar con ID: " + id));
        return toDetalleDto(estandar);
    }

    @Transactional(readOnly = true)
    public EstandarDetalleDto obtenerVigentePorCarrera(UUID carreraId) {
        if (carreraId == null) {
            throw new DomainValidationException("El ID de la carrera es obligatorio.");
        }
        EstandarJpaEntity estandar = estandarRepository
                .findByCarreraIdAndEstadoVigencia(carreraId, EstadoVigenciaEstandar.VIGENTE)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "La carrera indicada no posee un estándar vigente configurado."));
        return toDetalleDto(estandar);
    }

    public EstandarDetalleDto crear(GuardarEstandarRequest req) {
        validarRequest(req, true, Map.of());
        CarreraJpaEntity carrera = carreraRepository.findById(req.carreraId())
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la carrera ID: " + req.carreraId()));
        validarPermisoGestionCarrera(carrera);

        EstadoVigenciaEstandar estadoInicial = req.estadoVigencia() != null
                ? req.estadoVigencia()
                : EstadoVigenciaEstandar.VIGENTE;

        if (estadoInicial == EstadoVigenciaEstandar.VIGENTE) {
            degradarVigenteAnterior(carrera.getId(), null);
        }

        Instant now = Instant.now();
        EstandarJpaEntity estandar = new EstandarJpaEntity();
        estandar.setId(UUID.randomUUID());
        estandar.setCarrera(carrera);
        estandar.setEstadoVigencia(estadoInicial);
        estandar.setCreadoPor(authenticatedUserProvider != null
                ? authenticatedUserProvider.getAuthenticatedUserIdOrNull()
                : null);
        estandar.setCreadoEn(now);
        estandar.setActualizadoEn(now);
        aplicarCabecera(estandar, req);

        EstandarJpaEntity guardado = estandarRepository.save(estandar);
        guardarEstructuraHija(guardado, req, Map.of());
        return toDetalleDto(guardado);
    }

    public EstandarDetalleDto actualizar(UUID id, GuardarEstandarRequest req) {
        EstandarJpaEntity estandar = estandarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el estándar ID: " + id));
        validarPermisoGestionCarrera(estandar.getCarrera());

        if (estandar.getEstadoVigencia() == EstadoVigenciaEstandar.NO_VIGENTE) {
            throw new DomainValidationException(
                    "No se puede editar un estándar NO VIGENTE. Cree una nueva versión si requiere cambios normativos.");
        }
        long planesAsociados = planRepository.countByEstandarId(id);
        if (planesAsociados > 0) {
            throw new DomainValidationException(
                    "Este estándar ya tiene " + planesAsociados + " plan(es) de estudio asociados y no puede modificarse. Cree una nueva versión.");
        }

        Map<UUID, String> codigosFormaExistentes = new HashMap<>();
        if (formaEvaluacion22Repository != null) {
            for (EstandarFormaEvaluacion22JpaEntity f : orEmpty(formaEvaluacion22Repository.findByEstandarIdOrderByOrdenAsc(id))) {
                if (f.getId() != null && f.getCodigo() != null) {
                    codigosFormaExistentes.put(f.getId(), normalizarCodigoLookup(f.getCodigo()));
                }
            }
        }

        validarRequest(req, false, codigosFormaExistentes);
        aplicarCabecera(estandar, req);
        estandar.setActualizadoEn(Instant.now());
        EstandarJpaEntity guardado = estandarRepository.save(estandar);

        // Borrado en orden seguro para FKs (áreas espejo y grupos/escalas antes de CCB/formas/grupos 2.4)
        areaRepository.deleteByEstandarId(id);
        grupoRepository.deleteByEstandarId(id);
        escalaRepository.deleteByEstandarId(id);
        areaRepository.flush();
        grupoRepository.flush();
        escalaRepository.flush();

        if (ccbGrupoRepository != null) {
            ccbGrupoRepository.deleteByEstandarId(id);
            ccbGrupoRepository.flush();
        }
        if (formaEvaluacion22Repository != null) {
            formaEvaluacion22Repository.deleteByEstandarId(id);
            formaEvaluacion22Repository.flush();
        }
        if (practicaGrupo24Repository != null) {
            practicaGrupo24Repository.deleteByEstandarId(id);
            practicaGrupo24Repository.flush();
        }

        guardarEstructuraHija(guardado, req, codigosFormaExistentes);
        return toDetalleDto(guardado);
    }

    public EstandarDetalleDto cambiarVigencia(UUID id, CambiarVigenciaEstandarRequest req) {
        if (req == null || req.estadoVigencia() == null) {
            throw new DomainValidationException("El nuevo estado de vigencia del estándar es obligatorio.");
        }
        EstandarJpaEntity estandar = estandarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el estándar ID: " + id));
        validarPermisoGestionCarrera(estandar.getCarrera());

        if (req.estadoVigencia() == EstadoVigenciaEstandar.VIGENTE
                && estandar.getCarrera() != null) {
            degradarVigenteAnterior(estandar.getCarrera().getId(), id);
        }

        estandar.setEstadoVigencia(req.estadoVigencia());
        estandar.setActualizadoEn(Instant.now());
        return toDetalleDto(estandarRepository.save(estandar));
    }

    public EstandarDetalleDto crearNuevaVersion(UUID id) {
        EstandarJpaEntity origen = estandarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el estándar ID: " + id));
        validarPermisoGestionCarrera(origen.getCarrera());

        EstandarDetalleDto detalleOrigen = toDetalleDto(origen);
        if (origen.getCarrera() != null) {
            degradarVigenteAnterior(origen.getCarrera().getId(), null);
        }

        Instant now = Instant.now();
        EstandarJpaEntity nuevo = new EstandarJpaEntity();
        nuevo.setId(UUID.randomUUID());
        nuevo.setCarrera(origen.getCarrera());
        nuevo.setNombre(siguienteNombreVersion(origen.getNombre()));
        nuevo.setResolucionMinisterial(origen.getResolucionMinisterial());
        nuevo.setDescripcion(origen.getDescripcion());
        nuevo.setAnioVigencia(origen.getAnioVigencia());
        nuevo.setEstadoVigencia(EstadoVigenciaEstandar.VIGENTE);
        nuevo.setTipoSeccion22(origen.getTipoSeccion22());
        nuevo.setTipoEvaluacion22(origen.getTipoEvaluacion22());
        nuevo.setInstrucciones22(origen.getInstrucciones22());
        nuevo.setObservaciones(origen.getObservaciones());
        nuevo.setDuracionMinimaAnios(origen.getDuracionMinimaAnios());
        nuevo.setCcbOrganizadosPorGrupos(detalleOrigen.ccbOrganizadosPorGrupos());
        nuevo.setDesarrollaCompetencias22(detalleOrigen.desarrollaCompetencias22());
        nuevo.setAgrupaCompetencias22(detalleOrigen.agrupaCompetencias22());
        nuevo.setPracticaDistribuidaEnGrupos(detalleOrigen.practicaDistribuidaEnGrupos());
        nuevo.setHabilitar311(origen.getHabilitar311());
        nuevo.setModo311(origen.getModo311());
        nuevo.setHorasMinimasTotal311(origen.getHorasMinimasTotal311());
        nuevo.setHabilitar312(origen.getHabilitar312());
        nuevo.setModo312(origen.getModo312());
        nuevo.setHorasMinimasTotal312(origen.getHorasMinimasTotal312());
        nuevo.setCreadoPor(authenticatedUserProvider != null
                ? authenticatedUserProvider.getAuthenticatedUserIdOrNull()
                : null);
        nuevo.setCreadoEn(now);
        nuevo.setActualizadoEn(now);

        EstandarJpaEntity guardado = estandarRepository.save(nuevo);

        List<GuardarEstandarRequest.GrupoCcb21Request> ccbClonado = orEmpty(detalleOrigen.gruposCcb21()).stream()
                .map(g -> new GuardarEstandarRequest.GrupoCcb21Request(
                        g.orden(),
                        g.codigo(),
                        g.titulo(),
                        g.descripcion(),
                        g.horasMinimasCarrera(),
                        g.habilitado(),
                        orEmpty(g.items()).stream()
                                .map(it -> new GuardarEstandarRequest.ItemCcb21Request(
                                        it.orden(), it.codigo(), it.titulo(), it.descripcion()))
                                .toList()))
                .toList();

        List<GuardarEstandarRequest.FormaEvaluacion22Request> formasClonadas =
                orEmpty(detalleOrigen.formasEvaluacion22()).stream()
                        .map(f -> new GuardarEstandarRequest.FormaEvaluacion22Request(
                                f.orden(),
                                f.codigo(),
                                f.nombre(),
                                f.descripcion(),
                                orEmpty(f.escalas()).stream()
                                        .map(e -> new GuardarEstandarRequest.EscalaItemRequest(
                                                e.orden(), e.codigo(), e.etiqueta(),
                                                e.descripcionReferencia(), e.esValorPorDefecto(), f.codigo()))
                                        .toList()))
                        .toList();

        List<GuardarEstandarRequest.EscalaItemRequest> escalasLegacyClonadas =
                orEmpty(detalleOrigen.escalas()).stream()
                        .filter(e -> e.formaEvaluacionId() == null)
                        .map(e -> new GuardarEstandarRequest.EscalaItemRequest(
                                e.orden(), e.codigo(), e.etiqueta(),
                                e.descripcionReferencia(), e.esValorPorDefecto(), null))
                        .toList();

        List<GuardarEstandarRequest.Grupo22Request> grupos22Clonados =
                orEmpty(detalleOrigen.grupos22()).stream()
                        .map(g -> new GuardarEstandarRequest.Grupo22Request(
                                g.orden(),
                                g.codigo(),
                                g.titulo(),
                                g.descripcion(),
                                g.habilitado(),
                                orEmpty(g.items()).stream()
                                        .map(i -> new GuardarEstandarRequest.Item22Request(
                                                i.orden(), i.enunciado(), null, i.formaEvaluacionCodigo()))
                                        .toList()))
                        .toList();

        List<GuardarEstandarRequest.GrupoPractica24Request> grupos24Clonados =
                orEmpty(detalleOrigen.gruposPractica24()).stream()
                        .map(g -> new GuardarEstandarRequest.GrupoPractica24Request(
                                g.orden(),
                                g.codigo(),
                                g.titulo(),
                                g.descripcion(),
                                g.habilitado(),
                                orEmpty(g.items()).stream()
                                        .map(a -> new GuardarEstandarRequest.AreaCargaHorariaRequest(
                                                TipoSeccionCargaHoraria.PRACTICA_312,
                                                a.orden(), a.codigo(), a.nombre(),
                                                a.etiquetaPractica(), a.habilitada(), a.horasMinimasCarrera()))
                                        .toList()))
                        .toList();

        List<GuardarEstandarRequest.AreaCargaHorariaRequest> areasLegacyClonadas =
                orEmpty(detalleOrigen.areasCargaHoraria()).stream()
                        .filter(a -> a.ccbGrupoId() == null && a.practicaGrupo24Id() == null)
                        .map(a -> new GuardarEstandarRequest.AreaCargaHorariaRequest(
                                a.tipoSeccion(), a.orden(), a.codigo(), a.nombre(),
                                a.etiquetaPractica(), a.habilitada(), a.horasMinimasCarrera()))
                        .toList();

        GuardarEstandarRequest reqClonado = new GuardarEstandarRequest(
                origen.getCarrera() != null ? origen.getCarrera().getId() : null,
                guardado.getNombre(),
                guardado.getResolucionMinisterial(),
                guardado.getDescripcion(),
                guardado.getAnioVigencia(),
                EstadoVigenciaEstandar.VIGENTE,
                guardado.getTipoSeccion22(),
                guardado.getTipoEvaluacion22(),
                guardado.getInstrucciones22(),
                guardado.getObservaciones(),
                guardado.getDuracionMinimaAnios(),
                guardado.getCcbOrganizadosPorGrupos(),
                guardado.getDesarrollaCompetencias22(),
                guardado.getAgrupaCompetencias22(),
                guardado.getPracticaDistribuidaEnGrupos(),
                guardado.getHabilitar311(),
                guardado.getModo311(),
                guardado.getHorasMinimasTotal311(),
                guardado.getHabilitar312(),
                guardado.getModo312(),
                guardado.getHorasMinimasTotal312(),
                ccbClonado,
                formasClonadas,
                escalasLegacyClonadas,
                grupos22Clonados,
                grupos24Clonados,
                areasLegacyClonadas
        );

        guardarEstructuraHija(guardado, reqClonado, Map.of());
        return toDetalleDto(guardado);
    }

    public EstandarDetalleDto toDetalleDto(EstandarJpaEntity estandar) {
        UUID id = estandar.getId();
        List<EstandarEscalaEvaluacionJpaEntity> escalasEnt =
                orEmpty(escalaRepository.findByEstandarIdOrderByOrdenAsc(id));
        List<EstandarGrupo22JpaEntity> gruposEnt =
                orEmpty(grupoRepository.findByEstandarIdOrderByOrdenAsc(id));
        List<EstandarAreaCargaHorariaJpaEntity> areasEnt =
                orEmpty(areaRepository.findByEstandarIdOrderByOrdenAsc(id));
        List<EstandarCcbGrupoJpaEntity> ccbGruposEnt = ccbGrupoRepository != null
                ? orEmpty(ccbGrupoRepository.findByEstandarIdOrderByOrdenAsc(id))
                : List.of();
        List<EstandarFormaEvaluacion22JpaEntity> formasEnt = formaEvaluacion22Repository != null
                ? orEmpty(formaEvaluacion22Repository.findByEstandarIdOrderByOrdenAsc(id))
                : List.of();
        List<EstandarPracticaGrupo24JpaEntity> practicaGrupos24Ent = practicaGrupo24Repository != null
                ? orEmpty(practicaGrupo24Repository.findByEstandarIdOrderByOrdenAsc(id))
                : List.of();

        Map<UUID, String> formaCodigoById = new HashMap<>();
        for (EstandarFormaEvaluacion22JpaEntity f : formasEnt) {
            if (f.getId() != null) {
                formaCodigoById.put(f.getId(), f.getCodigo());
            }
        }

        Map<UUID, List<EstandarCcbItemJpaEntity>> ccbItemsPorGrupo = Map.of();
        if (!ccbGruposEnt.isEmpty() && ccbItemRepository != null) {
            List<UUID> ccbGrupoIds = ccbGruposEnt.stream().map(EstandarCcbGrupoJpaEntity::getId).toList();
            List<EstandarCcbItemJpaEntity> ccbItems = orEmpty(ccbItemRepository.findByCcbGrupoIdInOrderByOrdenAsc(ccbGrupoIds));
            ccbItemsPorGrupo = ccbItems.stream()
                    .filter(i -> i.getCcbGrupo() != null && i.getCcbGrupo().getId() != null)
                    .collect(Collectors.groupingBy(i -> i.getCcbGrupo().getId()));
        }

        Map<UUID, List<EstandarItem22JpaEntity>> itemsPorGrupo = Map.of();
        if (!gruposEnt.isEmpty()) {
            List<UUID> grupoIds = gruposEnt.stream().map(EstandarGrupo22JpaEntity::getId).toList();
            List<EstandarItem22JpaEntity> items = orEmpty(itemRepository.findByGrupoIdInOrderByOrdenAsc(grupoIds));
            itemsPorGrupo = items.stream()
                    .filter(i -> i.getGrupo() != null && i.getGrupo().getId() != null)
                    .collect(Collectors.groupingBy(i -> i.getGrupo().getId()));
        }

        long planesAsociados = planRepository.countByEstandarId(id);
        boolean editable = estandar.getEstadoVigencia() == EstadoVigenciaEstandar.VIGENTE && planesAsociados == 0;

        // 2.1 CCB
        Map<UUID, List<EstandarCcbItemJpaEntity>> finalCcbItemsPorGrupo = ccbItemsPorGrupo;
        List<EstandarDetalleDto.GrupoCcb21Dto> gruposCcb21 = ccbGruposEnt.stream()
                .map(g -> {
                    List<EstandarDetalleDto.ItemCcb21Dto> items = finalCcbItemsPorGrupo
                            .getOrDefault(g.getId(), List.of()).stream()
                            .map(it -> new EstandarDetalleDto.ItemCcb21Dto(
                                    it.getId(), it.getOrden(), it.getCodigo(), it.getTitulo(), it.getDescripcion()))
                            .toList();
                    return new EstandarDetalleDto.GrupoCcb21Dto(
                            g.getId(),
                            g.getOrden(),
                            g.getCodigo(),
                            g.getTitulo(),
                            g.getDescripcion(),
                            g.getHorasMinimasCarrera(),
                            Boolean.TRUE.equals(g.getHabilitado()),
                            items
                    );
                })
                .toList();

        // Escalas (global + por forma)
        List<EstandarDetalleDto.EscalaDto> escalas = escalasEnt.stream()
                .map(e -> {
                    UUID fId = e.getFormaEvaluacion() != null ? e.getFormaEvaluacion().getId() : null;
                    String fCod = fId != null
                            ? formaCodigoById.getOrDefault(fId, e.getFormaEvaluacion().getCodigo())
                            : null;
                    return new EstandarDetalleDto.EscalaDto(
                            e.getId(),
                            e.getOrden(),
                            e.getCodigo(),
                            e.getEtiqueta(),
                            e.getDescripcionReferencia(),
                            Boolean.TRUE.equals(e.getEsValorPorDefecto()),
                            fId,
                            fCod);
                })
                .toList();

        Map<UUID, List<EstandarDetalleDto.EscalaDto>> escalasPorForma = escalas.stream()
                .filter(e -> e.formaEvaluacionId() != null)
                .collect(Collectors.groupingBy(EstandarDetalleDto.EscalaDto::formaEvaluacionId));

        List<EstandarDetalleDto.FormaEvaluacion22Dto> formas22 = formasEnt.stream()
                .map(f -> new EstandarDetalleDto.FormaEvaluacion22Dto(
                        f.getId(),
                        f.getOrden(),
                        f.getCodigo(),
                        f.getNombre(),
                        f.getDescripcion(),
                        escalasPorForma.getOrDefault(f.getId(), List.of())))
                .toList();

        // 2.2 Grupos e ítems
        Map<UUID, List<EstandarItem22JpaEntity>> finalItemsPorGrupo = itemsPorGrupo;
        List<EstandarDetalleDto.Grupo22Dto> grupos = gruposEnt.stream()
                .map(g -> {
                    List<EstandarDetalleDto.Item22Dto> items = finalItemsPorGrupo
                            .getOrDefault(g.getId(), List.of()).stream()
                            .map(it -> {
                                UUID fId = it.getFormaEvaluacion() != null ? it.getFormaEvaluacion().getId() : null;
                                String fCod = fId != null
                                        ? formaCodigoById.getOrDefault(fId, it.getFormaEvaluacion().getCodigo())
                                        : null;
                                return new EstandarDetalleDto.Item22Dto(
                                        it.getId(), it.getOrden(), it.getEnunciado(), fId, fCod);
                            })
                            .toList();
                    return new EstandarDetalleDto.Grupo22Dto(
                            g.getId(),
                            g.getOrden(),
                            g.getCodigo(),
                            g.getTitulo(),
                            g.getDescripcion(),
                            Boolean.TRUE.equals(g.getHabilitado()),
                            items
                    );
                })
                .toList();

        // Áreas de carga horaria (incluyendo espejo 2.1->2.3 e ítems 2.4)
        List<EstandarDetalleDto.AreaCargaHorariaDto> areas = areasEnt.stream()
                .map(a -> new EstandarDetalleDto.AreaCargaHorariaDto(
                        a.getId(),
                        a.getTipoSeccion() != null ? a.getTipoSeccion() : TipoSeccionCargaHoraria.CARGA_TOTAL_311,
                        a.getOrden(),
                        a.getCodigo(),
                        a.getNombre(),
                        a.getEtiquetaPractica(),
                        Boolean.TRUE.equals(a.getHabilitada()),
                        a.getHorasMinimasCarrera(),
                        a.getCcbGrupo() != null ? a.getCcbGrupo().getId() : null,
                        a.getPracticaGrupo24() != null ? a.getPracticaGrupo24().getId() : null))
                .toList();

        // 2.4 Grupos de práctica con sus ítems
        Map<UUID, List<EstandarDetalleDto.AreaCargaHorariaDto>> itemsPorGrupo24 = areas.stream()
                .filter(a -> a.practicaGrupo24Id() != null)
                .collect(Collectors.groupingBy(EstandarDetalleDto.AreaCargaHorariaDto::practicaGrupo24Id));

        List<EstandarDetalleDto.GrupoPractica24Dto> gruposPractica24 = practicaGrupos24Ent.stream()
                .map(g -> new EstandarDetalleDto.GrupoPractica24Dto(
                        g.getId(),
                        g.getOrden(),
                        g.getCodigo(),
                        g.getTitulo(),
                        g.getDescripcion(),
                        Boolean.TRUE.equals(g.getHabilitado()),
                        itemsPorGrupo24.getOrDefault(g.getId(), List.of())))
                .toList();

        boolean ccbPorGrupos = Boolean.TRUE.equals(estandar.getCcbOrganizadosPorGrupos());
        boolean desarrolla22 = estandar.getDesarrollaCompetencias22() != null
                ? Boolean.TRUE.equals(estandar.getDesarrollaCompetencias22())
                : estandar.getTipoSeccion22() != TipoSeccionEstandar22.NINGUNA;
        boolean agrupa22 = estandar.getAgrupaCompetencias22() == null || Boolean.TRUE.equals(estandar.getAgrupaCompetencias22());
        boolean practicaPorGrupos = Boolean.TRUE.equals(estandar.getPracticaDistribuidaEnGrupos());

        boolean hab311 = estandar.getHabilitar311() == null || Boolean.TRUE.equals(estandar.getHabilitar311());
        ModoSeccion311 m311 = estandar.getModo311() != null
                ? estandar.getModo311()
                : (estandar.getTipoSeccion22() == TipoSeccionEstandar22.EJES
                        ? ModoSeccion311.BLOQUES_CURRICULARES
                        : ModoSeccion311.AREAS_TEMATICAS);
        boolean hab312 = estandar.getHabilitar312() == null || Boolean.TRUE.equals(estandar.getHabilitar312());
        ModoSeccion312 m312 = estandar.getModo312() != null
                ? estandar.getModo312()
                : (estandar.getTipoSeccion22() == TipoSeccionEstandar22.EJES
                        ? ModoSeccion312.MODALIDADES_PRACTICAS
                        : ModoSeccion312.AREAS_PRACTICAS);

        return new EstandarDetalleDto(
                estandar.getId(),
                estandar.getCarrera() != null ? estandar.getCarrera().getId() : null,
                estandar.getCarrera() != null ? estandar.getCarrera().getNombre() : null,
                estandar.getCarrera() != null ? estandar.getCarrera().getSigla() : null,
                estandar.getNombre(),
                estandar.getResolucionMinisterial(),
                estandar.getDescripcion(),
                estandar.getAnioVigencia(),
                estandar.getEstadoVigencia(),
                estandar.getTipoSeccion22(),
                estandar.getTipoEvaluacion22(),
                estandar.getInstrucciones22(),
                estandar.getObservaciones(),
                estandar.getDuracionMinimaAnios(),
                ccbPorGrupos,
                desarrolla22,
                agrupa22,
                practicaPorGrupos,
                hab311,
                m311,
                estandar.getHorasMinimasTotal311(),
                hab312,
                m312,
                estandar.getHorasMinimasTotal312(),
                planesAsociados,
                editable,
                gruposCcb21,
                formas22,
                escalas,
                grupos,
                gruposPractica24,
                areas,
                estandar.getCreadoEn(),
                estandar.getActualizadoEn()
        );
    }

    private EstandarResumenDto toResumenDto(EstandarJpaEntity estandar) {
        UUID id = estandar.getId();
        List<EstandarGrupo22JpaEntity> grupos = orEmpty(grupoRepository.findByEstandarIdOrderByOrdenAsc(id));
        int gruposHabilitados = (int) grupos.stream().filter(g -> Boolean.TRUE.equals(g.getHabilitado())).count();
        int totalItems = 0;
        if (!grupos.isEmpty()) {
            Set<UUID> habilitadosIds = grupos.stream()
                    .filter(g -> Boolean.TRUE.equals(g.getHabilitado()))
                    .map(EstandarGrupo22JpaEntity::getId)
                    .collect(Collectors.toSet());
            if (!habilitadosIds.isEmpty()) {
                totalItems = orEmpty(itemRepository.findByGrupoIdInOrderByOrdenAsc(habilitadosIds)).size();
            }
        }
        List<EstandarAreaCargaHorariaJpaEntity> areasAll = orEmpty(areaRepository.findByEstandarIdOrderByOrdenAsc(id));
        int areasHabilitadas = (int) areasAll.stream()
                .filter(a -> Boolean.TRUE.equals(a.getHabilitada()))
                .filter(a -> a.getTipoSeccion() == null || a.getTipoSeccion() == TipoSeccionCargaHoraria.CARGA_TOTAL_311)
                .count();
        long planesAsociados = planRepository.countByEstandarId(id);
        boolean editable = estandar.getEstadoVigencia() == EstadoVigenciaEstandar.VIGENTE && planesAsociados == 0;

        return new EstandarResumenDto(
                estandar.getId(),
                estandar.getCarrera() != null ? estandar.getCarrera().getId() : null,
                estandar.getCarrera() != null ? estandar.getCarrera().getNombre() : null,
                estandar.getCarrera() != null ? estandar.getCarrera().getSigla() : null,
                estandar.getNombre(),
                estandar.getResolucionMinisterial(),
                estandar.getAnioVigencia(),
                estandar.getEstadoVigencia(),
                estandar.getTipoSeccion22(),
                estandar.getTipoEvaluacion22(),
                gruposHabilitados,
                totalItems,
                areasHabilitadas,
                planesAsociados,
                editable,
                estandar.getCreadoEn(),
                estandar.getActualizadoEn()
        );
    }

    private void degradarVigenteAnterior(UUID carreraId, UUID excluirId) {
        estandarRepository.findByCarreraIdAndEstadoVigencia(carreraId, EstadoVigenciaEstandar.VIGENTE)
                .ifPresent(anterior -> {
                    if (!anterior.getId().equals(excluirId)) {
                        anterior.setEstadoVigencia(EstadoVigenciaEstandar.NO_VIGENTE);
                        anterior.setActualizadoEn(Instant.now());
                        estandarRepository.save(anterior);
                        estandarRepository.flush();
                    }
                });
    }

    private void aplicarCabecera(EstandarJpaEntity estandar, GuardarEstandarRequest req) {
        estandar.setNombre(req.nombre().trim());
        estandar.setResolucionMinisterial(req.resolucionMinisterial() != null ? req.resolucionMinisterial().trim() : null);
        estandar.setDescripcion(trimToNull(req.descripcion()));
        estandar.setAnioVigencia(req.anioVigencia());

        boolean desarrolla22 = resolverDesarrollaCompetencias22(req);
        boolean agrupa22 = desarrolla22
                && (req.agrupaCompetencias22() == null || Boolean.TRUE.equals(req.agrupaCompetencias22()));

        TipoSeccionEstandar22 tipo22 = desarrolla22
                ? resolverTipoSeccion22(req, true)
                : TipoSeccionEstandar22.NINGUNA;
        TipoEvaluacionEstandar22 eval22 = desarrolla22
                ? resolverTipoEvaluacion22(req, tipo22)
                : TipoEvaluacionEstandar22.NINGUNA;

        estandar.setTipoSeccion22(tipo22);
        estandar.setTipoEvaluacion22(eval22);
        estandar.setInstrucciones22(req.instrucciones22() != null ? req.instrucciones22().trim() : null);
        estandar.setObservaciones(req.observaciones() != null ? req.observaciones().trim() : null);
        estandar.setDuracionMinimaAnios(req.duracionMinimaAnios());
        estandar.setCcbOrganizadosPorGrupos(Boolean.TRUE.equals(req.ccbOrganizadosPorGrupos()));
        estandar.setDesarrollaCompetencias22(desarrolla22);
        estandar.setAgrupaCompetencias22(agrupa22);
        estandar.setPracticaDistribuidaEnGrupos(Boolean.TRUE.equals(req.practicaDistribuidaEnGrupos()));

        boolean hab311 = req.habilitar311() == null || Boolean.TRUE.equals(req.habilitar311());
        ModoSeccion311 m311 = req.modo311() != null
                ? req.modo311()
                : (tipo22 == TipoSeccionEstandar22.EJES
                        ? ModoSeccion311.BLOQUES_CURRICULARES
                        : ModoSeccion311.AREAS_TEMATICAS);
        boolean hab312 = req.habilitar312() == null || Boolean.TRUE.equals(req.habilitar312());
        ModoSeccion312 m312 = req.modo312() != null
                ? req.modo312()
                : (tipo22 == TipoSeccionEstandar22.EJES
                        ? ModoSeccion312.MODALIDADES_PRACTICAS
                        : ModoSeccion312.AREAS_PRACTICAS);

        estandar.setHabilitar311(hab311);
        estandar.setModo311(m311);
        estandar.setHorasMinimasTotal311(hab311 ? normalizarHorasMinimas(req.horasMinimasTotal311()) : null);
        estandar.setHabilitar312(hab312);
        estandar.setModo312(m312);
        estandar.setHorasMinimasTotal312(hab312 ? normalizarHorasMinimas(req.horasMinimasTotal312()) : null);
    }

    private void guardarEstructuraHija(
            EstandarJpaEntity estandar,
            GuardarEstandarRequest req,
            Map<UUID, String> codigosFormaExistentes
    ) {
        Map<TipoSeccionCargaHoraria, Set<String>> codigosPorSeccion = new EnumMap<>(TipoSeccionCargaHoraria.class);
        Map<TipoSeccionCargaHoraria, Integer> ordenPorSeccion = new EnumMap<>(TipoSeccionCargaHoraria.class);
        List<EstandarAreaCargaHorariaJpaEntity> areasAGuardar = new ArrayList<>();

        // 1. Anexo 2.1 — CCB y espejo automático hacia estandar_area_carga_horaria (CARGA_TOTAL_311)
        boolean ccbPorGrupos = Boolean.TRUE.equals(estandar.getCcbOrganizadosPorGrupos());
        if (ccbPorGrupos && ccbGrupoRepository != null) {
            Set<String> codigosCcb = new HashSet<>();
            int ordenCcb = 1;
            List<EstandarCcbItemJpaEntity> ccbItemsAGuardar = new ArrayList<>();
            for (GuardarEstandarRequest.GrupoCcb21Request gReq : orEmpty(req.gruposCcb21())) {
                if (gReq == null || gReq.titulo() == null || gReq.titulo().isBlank()) {
                    continue;
                }
                String baseCod = gReq.codigo() != null && !gReq.codigo().isBlank()
                        ? normalizarCodigo(gReq.codigo())
                        : normalizarCodigo(gReq.titulo());
                String cod = hacerCodigoUnico(baseCod, codigosCcb);
                boolean hab = gReq.habilitado() == null || Boolean.TRUE.equals(gReq.habilitado());
                int ordenFinal = gReq.orden() != null ? gReq.orden() : ordenCcb;

                EstandarCcbGrupoJpaEntity grupoCcb = new EstandarCcbGrupoJpaEntity();
                grupoCcb.setId(UUID.randomUUID());
                grupoCcb.setEstandar(estandar);
                grupoCcb.setOrden(ordenFinal);
                grupoCcb.setCodigo(cod);
                grupoCcb.setTitulo(truncar(gReq.titulo().trim(), 200));
                grupoCcb.setDescripcion(trimToNull(gReq.descripcion()));
                grupoCcb.setHorasMinimasCarrera(hab ? normalizarHorasMinimas(gReq.horasMinimasCarrera()) : null);
                grupoCcb.setHabilitado(hab);
                EstandarCcbGrupoJpaEntity grupoCcbGuardado = ccbGrupoRepository.save(grupoCcb);

                if (ccbItemRepository != null && gReq.items() != null) {
                    int ordenIt = 1;
                    for (GuardarEstandarRequest.ItemCcb21Request itReq : gReq.items()) {
                        if (itReq == null || itReq.titulo() == null || itReq.titulo().isBlank()) {
                            continue;
                        }
                        EstandarCcbItemJpaEntity ccbItem = new EstandarCcbItemJpaEntity();
                        ccbItem.setId(UUID.randomUUID());
                        ccbItem.setCcbGrupo(grupoCcbGuardado);
                        ccbItem.setOrden(itReq.orden() != null ? itReq.orden() : ordenIt);
                        ccbItem.setCodigo(itReq.codigo() != null && !itReq.codigo().isBlank()
                                ? normalizarCodigo(itReq.codigo())
                                : null);
                        ccbItem.setTitulo(itReq.titulo().trim());
                        ccbItem.setDescripcion(trimToNull(itReq.descripcion()));
                        ccbItemsAGuardar.add(ccbItem);
                        ordenIt++;
                    }
                }

                // Espejo automático 2.1 -> 2.3 (CARGA_TOTAL_311)
                Set<String> codigos311 = codigosPorSeccion.computeIfAbsent(
                        TipoSeccionCargaHoraria.CARGA_TOTAL_311, k -> new HashSet<>());
                String codEspejo = hacerCodigoUnico(cod, codigos311);
                EstandarAreaCargaHorariaJpaEntity espejo311 = new EstandarAreaCargaHorariaJpaEntity();
                espejo311.setId(UUID.randomUUID());
                espejo311.setEstandar(estandar);
                espejo311.setCcbGrupo(grupoCcbGuardado);
                espejo311.setTipoSeccion(TipoSeccionCargaHoraria.CARGA_TOTAL_311);
                espejo311.setOrden(ordenFinal);
                espejo311.setCodigo(codEspejo);
                espejo311.setNombre(truncar(grupoCcbGuardado.getTitulo(), 180));
                espejo311.setEtiquetaPractica(truncar(grupoCcbGuardado.getTitulo(), 220));
                espejo311.setHabilitada(hab);
                espejo311.setHorasMinimasCarrera(hab ? normalizarHorasMinimas(grupoCcbGuardado.getHorasMinimasCarrera()) : null);
                areasAGuardar.add(espejo311);

                ordenCcb++;
                ordenPorSeccion.put(TipoSeccionCargaHoraria.CARGA_TOTAL_311,
                        Math.max(ordenPorSeccion.getOrDefault(TipoSeccionCargaHoraria.CARGA_TOTAL_311, 1), ordenFinal + 1));
            }
            if (!ccbItemsAGuardar.isEmpty() && ccbItemRepository != null) {
                ccbItemRepository.saveAll(ccbItemsAGuardar);
            }
        }

        // 2. Anexo 2.2 — Formas de evaluación, escalas, grupos e ítems
        boolean desarrolla22 = Boolean.TRUE.equals(estandar.getDesarrollaCompetencias22())
                && estandar.getTipoSeccion22() != TipoSeccionEstandar22.NINGUNA;
        if (desarrolla22) {
            List<EstandarEscalaEvaluacionJpaEntity> escalasAGuardar = new ArrayList<>();
            Map<String, EstandarFormaEvaluacion22JpaEntity> formasPorCodigo = new LinkedHashMap<>();
            Map<UUID, Set<String>> codigosEscalaPorForma = new HashMap<>();
            List<EstandarFormaEvaluacion22JpaEntity> formasGuardadas = new ArrayList<>();

            if (formaEvaluacion22Repository != null) {
                Set<String> codigosForma = new HashSet<>();
                int ordenForma = 1;
                for (GuardarEstandarRequest.FormaEvaluacion22Request fReq : orEmpty(req.formasEvaluacion22())) {
                    if (fReq == null || fReq.nombre() == null || fReq.nombre().isBlank()) {
                        continue;
                    }
                    String baseCod = fReq.codigo() != null && !fReq.codigo().isBlank()
                            ? normalizarCodigoLookup(fReq.codigo())
                            : normalizarCodigo(fReq.nombre());
                    String cod = hacerCodigoUnico(baseCod, codigosForma);

                    EstandarFormaEvaluacion22JpaEntity forma = new EstandarFormaEvaluacion22JpaEntity();
                    forma.setId(UUID.randomUUID());
                    forma.setEstandar(estandar);
                    forma.setOrden(fReq.orden() != null ? fReq.orden() : ordenForma);
                    forma.setCodigo(cod);
                    forma.setNombre(truncar(fReq.nombre().trim(), 180));
                    forma.setDescripcion(trimToNull(fReq.descripcion()));
                    EstandarFormaEvaluacion22JpaEntity formaGuardada = formaEvaluacion22Repository.save(forma);

                    formasGuardadas.add(formaGuardada);
                    formasPorCodigo.put(cod, formaGuardada);
                    Set<String> escSet = codigosEscalaPorForma.computeIfAbsent(formaGuardada.getId(), k -> new HashSet<>());

                    int ordenEsc = 1;
                    for (GuardarEstandarRequest.EscalaItemRequest eReq : orEmpty(fReq.escalas())) {
                        if (eReq == null || eReq.etiqueta() == null || eReq.etiqueta().isBlank()) {
                            continue;
                        }
                        escalasAGuardar.add(buildEscalaEntity(estandar, formaGuardada, eReq, ordenEsc, escSet));
                        ordenEsc++;
                    }
                    ordenForma++;
                }
            }

            // Escalas planas: vinculadas a forma por formaEvaluacionCodigo, o legacy si no hay formas
            Set<String> codigosEscalaLegacy = new HashSet<>();
            int ordenEscalaLegacy = 1;
            for (GuardarEstandarRequest.EscalaItemRequest eReq : orEmpty(req.escalas())) {
                if (eReq == null || eReq.etiqueta() == null || eReq.etiqueta().isBlank()) {
                    continue;
                }
                if (eReq.formaEvaluacionCodigo() != null && !eReq.formaEvaluacionCodigo().isBlank()) {
                    String fCodNorm = normalizarCodigoLookup(eReq.formaEvaluacionCodigo());
                    EstandarFormaEvaluacion22JpaEntity formaTarget = formasPorCodigo.get(fCodNorm);
                    if (formaTarget == null) {
                        throw new DomainValidationException(
                                "La escala \"" + eReq.etiqueta().trim()
                                        + "\" referencia una forma de evaluación inexistente: " + eReq.formaEvaluacionCodigo());
                    }
                    Set<String> escSet = codigosEscalaPorForma.computeIfAbsent(formaTarget.getId(), k -> new HashSet<>());
                    String baseEscCod = eReq.codigo() != null && !eReq.codigo().isBlank()
                            ? normalizarCodigoLookup(eReq.codigo())
                            : normalizarCodigo(eReq.etiqueta());
                    if (!escSet.contains(baseEscCod)) {
                        escalasAGuardar.add(buildEscalaEntity(estandar, formaTarget, eReq, escSet.size() + 1, escSet));
                    }
                } else if (formasGuardadas.isEmpty()) {
                    escalasAGuardar.add(buildEscalaEntity(estandar, null, eReq, ordenEscalaLegacy, codigosEscalaLegacy));
                    ordenEscalaLegacy++;
                }
            }
            if (!escalasAGuardar.isEmpty()) {
                escalaRepository.saveAll(escalasAGuardar);
            }

            EstandarFormaEvaluacion22JpaEntity formaUnica = formasGuardadas.size() == 1 ? formasGuardadas.get(0) : null;
            List<EstandarItem22JpaEntity> itemsAGuardar = new ArrayList<>();
            boolean agrupa22 = estandar.getAgrupaCompetencias22() == null
                    || Boolean.TRUE.equals(estandar.getAgrupaCompetencias22());

            if (!agrupa22) {
                EstandarGrupo22JpaEntity grupoUnico = new EstandarGrupo22JpaEntity();
                grupoUnico.setId(UUID.randomUUID());
                grupoUnico.setEstandar(estandar);
                grupoUnico.setOrden(1);
                grupoUnico.setCodigo(GRUPO_UNICO_CODIGO);
                grupoUnico.setTitulo(GRUPO_UNICO_TITULO);
                grupoUnico.setDescripcion(null);
                grupoUnico.setHabilitado(true);
                EstandarGrupo22JpaEntity grupoGuardado = grupoRepository.save(grupoUnico);

                int ordenItem = 1;
                for (GuardarEstandarRequest.Grupo22Request gReq : orEmpty(req.grupos22())) {
                    if (gReq == null || gReq.items() == null) {
                        continue;
                    }
                    for (GuardarEstandarRequest.Item22Request iReq : gReq.items()) {
                        if (iReq == null || iReq.enunciado() == null || iReq.enunciado().isBlank()) {
                            continue;
                        }
                        EstandarItem22JpaEntity item = new EstandarItem22JpaEntity();
                        item.setId(UUID.randomUUID());
                        item.setGrupo(grupoGuardado);
                        item.setFormaEvaluacion(resolverFormaParaItem(
                                iReq, formasPorCodigo, codigosFormaExistentes, formaUnica));
                        item.setOrden(iReq.orden() != null ? iReq.orden() : ordenItem);
                        item.setEnunciado(iReq.enunciado().trim());
                        itemsAGuardar.add(item);
                        ordenItem++;
                    }
                }
            } else {
                Set<String> codigosGrupo = new HashSet<>();
                int ordenGrupo = 1;
                for (GuardarEstandarRequest.Grupo22Request gReq : orEmpty(req.grupos22())) {
                    if (gReq == null || gReq.titulo() == null || gReq.titulo().isBlank()) {
                        continue;
                    }
                    String baseCod = gReq.codigo() != null && !gReq.codigo().isBlank()
                            ? normalizarCodigo(gReq.codigo())
                            : normalizarCodigo(gReq.titulo());
                    String cod = hacerCodigoUnico(baseCod, codigosGrupo);

                    EstandarGrupo22JpaEntity grupo = new EstandarGrupo22JpaEntity();
                    grupo.setId(UUID.randomUUID());
                    grupo.setEstandar(estandar);
                    grupo.setOrden(gReq.orden() != null ? gReq.orden() : ordenGrupo);
                    grupo.setCodigo(cod);
                    grupo.setTitulo(truncar(gReq.titulo().trim(), 200));
                    grupo.setDescripcion(trimToNull(gReq.descripcion()));
                    grupo.setHabilitado(gReq.habilitado() == null || Boolean.TRUE.equals(gReq.habilitado()));
                    EstandarGrupo22JpaEntity grupoGuardado = grupoRepository.save(grupo);

                    int ordenItem = 1;
                    if (gReq.items() != null) {
                        for (GuardarEstandarRequest.Item22Request iReq : gReq.items()) {
                            if (iReq == null || iReq.enunciado() == null || iReq.enunciado().isBlank()) {
                                continue;
                            }
                            EstandarItem22JpaEntity item = new EstandarItem22JpaEntity();
                            item.setId(UUID.randomUUID());
                            item.setGrupo(grupoGuardado);
                            item.setFormaEvaluacion(resolverFormaParaItem(
                                    iReq, formasPorCodigo, codigosFormaExistentes, formaUnica));
                            item.setOrden(iReq.orden() != null ? iReq.orden() : ordenItem);
                            item.setEnunciado(iReq.enunciado().trim());
                            itemsAGuardar.add(item);
                            ordenItem++;
                        }
                    }
                    ordenGrupo++;
                }
            }
            if (!itemsAGuardar.isEmpty()) {
                itemRepository.saveAll(itemsAGuardar);
            }
        }

        // 3. Anexo 2.4 — Grupos de formación práctica con sus ítems espejo (PRACTICA_312)
        boolean practicaPorGrupos = Boolean.TRUE.equals(estandar.getPracticaDistribuidaEnGrupos());
        if (practicaPorGrupos && practicaGrupo24Repository != null) {
            Set<String> codigosGrupo24 = new HashSet<>();
            int ordenGrupo24 = 1;
            for (GuardarEstandarRequest.GrupoPractica24Request gReq : orEmpty(req.gruposPractica24())) {
                if (gReq == null || gReq.titulo() == null || gReq.titulo().isBlank()) {
                    continue;
                }
                String baseCod = gReq.codigo() != null && !gReq.codigo().isBlank()
                        ? normalizarCodigo(gReq.codigo())
                        : normalizarCodigo(gReq.titulo());
                String cod = hacerCodigoUnico(baseCod, codigosGrupo24);
                boolean grupoHab = gReq.habilitado() == null || Boolean.TRUE.equals(gReq.habilitado());

                EstandarPracticaGrupo24JpaEntity grupo24 = new EstandarPracticaGrupo24JpaEntity();
                grupo24.setId(UUID.randomUUID());
                grupo24.setEstandar(estandar);
                grupo24.setOrden(gReq.orden() != null ? gReq.orden() : ordenGrupo24);
                grupo24.setCodigo(cod);
                grupo24.setTitulo(truncar(gReq.titulo().trim(), 200));
                grupo24.setDescripcion(trimToNull(gReq.descripcion()));
                grupo24.setHabilitado(grupoHab);
                EstandarPracticaGrupo24JpaEntity grupo24Guardado = practicaGrupo24Repository.save(grupo24);

                for (GuardarEstandarRequest.AreaCargaHorariaRequest aReq : orEmpty(gReq.items())) {
                    if (aReq == null || aReq.nombre() == null || aReq.nombre().isBlank()) {
                        continue;
                    }
                    Set<String> codigos312 = codigosPorSeccion.computeIfAbsent(
                            TipoSeccionCargaHoraria.PRACTICA_312, k -> new HashSet<>());
                    int nextOrden = ordenPorSeccion.getOrDefault(TipoSeccionCargaHoraria.PRACTICA_312, 1);
                    String baseAreaCod = aReq.codigo() != null && !aReq.codigo().isBlank()
                            ? normalizarCodigo(aReq.codigo())
                            : normalizarCodigo(aReq.nombre());
                    String codArea = hacerCodigoUnico(baseAreaCod, codigos312);
                    boolean filaHabilitada = grupoHab && (aReq.habilitada() == null || Boolean.TRUE.equals(aReq.habilitada()));

                    EstandarAreaCargaHorariaJpaEntity area = new EstandarAreaCargaHorariaJpaEntity();
                    area.setId(UUID.randomUUID());
                    area.setEstandar(estandar);
                    area.setPracticaGrupo24(grupo24Guardado);
                    area.setTipoSeccion(TipoSeccionCargaHoraria.PRACTICA_312);
                    area.setOrden(aReq.orden() != null ? aReq.orden() : nextOrden);
                    area.setCodigo(codArea);
                    area.setNombre(truncar(aReq.nombre().trim(), 180));
                    area.setEtiquetaPractica(truncar(
                            aReq.etiquetaPractica() != null && !aReq.etiquetaPractica().isBlank()
                                    ? aReq.etiquetaPractica().trim()
                                    : aReq.nombre().trim(), 220));
                    area.setHabilitada(filaHabilitada);
                    area.setHorasMinimasCarrera(filaHabilitada ? normalizarHorasMinimas(aReq.horasMinimasCarrera()) : null);
                    areasAGuardar.add(area);
                    ordenPorSeccion.put(TipoSeccionCargaHoraria.PRACTICA_312, nextOrden + 1);
                }
                ordenGrupo24++;
            }
        }

        // 4. Áreas legacy de carga horaria (sin duplicar secciones ya espejo desde 2.1 o 2.4)
        for (GuardarEstandarRequest.AreaCargaHorariaRequest aReq : orEmpty(req.areasCargaHoraria())) {
            if (aReq == null || aReq.nombre() == null || aReq.nombre().isBlank()) {
                continue;
            }
            TipoSeccionCargaHoraria tipoSec = aReq.tipoSeccion() != null
                    ? aReq.tipoSeccion()
                    : TipoSeccionCargaHoraria.CARGA_TOTAL_311;
            if (tipoSec == TipoSeccionCargaHoraria.CARGA_TOTAL_311 && ccbPorGrupos && ccbGrupoRepository != null) {
                continue;
            }
            if (tipoSec == TipoSeccionCargaHoraria.PRACTICA_312 && practicaPorGrupos && practicaGrupo24Repository != null) {
                continue;
            }
            Set<String> codigosUsados = codigosPorSeccion.computeIfAbsent(tipoSec, k -> new HashSet<>());
            int nextOrden = ordenPorSeccion.getOrDefault(tipoSec, 1);
            String baseCod = aReq.codigo() != null && !aReq.codigo().isBlank()
                    ? normalizarCodigo(aReq.codigo())
                    : normalizarCodigo(aReq.nombre());
            String cod = hacerCodigoUnico(baseCod, codigosUsados);

            boolean filaHabilitada = aReq.habilitada() == null || Boolean.TRUE.equals(aReq.habilitada());
            EstandarAreaCargaHorariaJpaEntity area = new EstandarAreaCargaHorariaJpaEntity();
            area.setId(UUID.randomUUID());
            area.setEstandar(estandar);
            area.setTipoSeccion(tipoSec);
            area.setOrden(aReq.orden() != null ? aReq.orden() : nextOrden);
            area.setCodigo(cod);
            area.setNombre(truncar(aReq.nombre().trim(), 180));
            area.setEtiquetaPractica(truncar(
                    aReq.etiquetaPractica() != null && !aReq.etiquetaPractica().isBlank()
                            ? aReq.etiquetaPractica().trim()
                            : aReq.nombre().trim(), 220));
            area.setHabilitada(filaHabilitada);
            area.setHorasMinimasCarrera(filaHabilitada ? normalizarHorasMinimas(aReq.horasMinimasCarrera()) : null);
            areasAGuardar.add(area);
            ordenPorSeccion.put(tipoSec, nextOrden + 1);
        }

        if (!areasAGuardar.isEmpty()) {
            areaRepository.saveAll(areasAGuardar);
        }
    }

    private EstandarEscalaEvaluacionJpaEntity buildEscalaEntity(
            EstandarJpaEntity estandar,
            EstandarFormaEvaluacion22JpaEntity forma,
            GuardarEstandarRequest.EscalaItemRequest eReq,
            int fallbackOrden,
            Set<String> codigosUsados
    ) {
        String baseCod = eReq.codigo() != null && !eReq.codigo().isBlank()
                ? normalizarCodigo(eReq.codigo())
                : normalizarCodigo(eReq.etiqueta());
        String cod = hacerCodigoUnico(baseCod, codigosUsados);

        EstandarEscalaEvaluacionJpaEntity esc = new EstandarEscalaEvaluacionJpaEntity();
        esc.setId(UUID.randomUUID());
        esc.setEstandar(estandar);
        esc.setFormaEvaluacion(forma);
        esc.setOrden(eReq.orden() != null ? eReq.orden() : fallbackOrden);
        esc.setCodigo(cod);
        esc.setEtiqueta(truncar(eReq.etiqueta().trim(), 120));
        esc.setDescripcionReferencia(eReq.descripcionReferencia() != null ? eReq.descripcionReferencia().trim() : null);
        esc.setEsValorPorDefecto(Boolean.TRUE.equals(eReq.esValorPorDefecto()));
        return esc;
    }

    private EstandarFormaEvaluacion22JpaEntity resolverFormaParaItem(
            GuardarEstandarRequest.Item22Request iReq,
            Map<String, EstandarFormaEvaluacion22JpaEntity> formasPorCodigo,
            Map<UUID, String> codigosFormaExistentes,
            EstandarFormaEvaluacion22JpaEntity formaUnica
    ) {
        if (formasPorCodigo.isEmpty()) {
            return null;
        }
        if (iReq.formaEvaluacionCodigo() != null && !iReq.formaEvaluacionCodigo().isBlank()) {
            String key = normalizarCodigoLookup(iReq.formaEvaluacionCodigo());
            EstandarFormaEvaluacion22JpaEntity f = formasPorCodigo.get(key);
            if (f == null) {
                throw new DomainValidationException(
                        "El ítem \"" + iReq.enunciado().trim()
                                + "\" referencia una forma de evaluación inexistente: " + iReq.formaEvaluacionCodigo());
            }
            return f;
        }
        if (iReq.formaEvaluacionId() != null) {
            String codExistente = codigosFormaExistentes.get(iReq.formaEvaluacionId());
            if (codExistente != null && formasPorCodigo.containsKey(codExistente)) {
                return formasPorCodigo.get(codExistente);
            }
            throw new DomainValidationException(
                    "El ítem \"" + iReq.enunciado().trim()
                            + "\" referencia un ID de forma de evaluación desconocido: " + iReq.formaEvaluacionId());
        }
        if (formaUnica != null) {
            return formaUnica;
        }
        throw new DomainValidationException(
                "Debe asignar una forma de evaluación al ítem \"" + iReq.enunciado().trim() + "\".");
    }

    private void validarRequest(
            GuardarEstandarRequest req,
            boolean requiereCarrera,
            Map<UUID, String> codigosFormaExistentes
    ) {
        if (req == null) {
            throw new DomainValidationException("Los datos del estándar son obligatorios.");
        }
        if (requiereCarrera && req.carreraId() == null) {
            throw new DomainValidationException("Debe seleccionar una carrera para el estándar.");
        }
        if (req.nombre() == null || req.nombre().isBlank()) {
            throw new DomainValidationException("El nombre del estándar es obligatorio.");
        }
        if (req.duracionMinimaAnios() != null && req.duracionMinimaAnios() <= 0) {
            throw new DomainValidationException("La duración mínima en años debe ser mayor a 0.");
        }

        // Validación 2.1 CCB
        boolean ccbPorGrupos = Boolean.TRUE.equals(req.ccbOrganizadosPorGrupos());
        if (req.gruposCcb21() != null) {
            for (GuardarEstandarRequest.GrupoCcb21Request g : req.gruposCcb21()) {
                if (g != null && g.horasMinimasCarrera() != null && g.horasMinimasCarrera() < 0) {
                    throw new DomainValidationException(
                            "Las horas mínimas del grupo CCB no pueden ser negativas ("
                                    + (g.titulo() != null ? g.titulo() : "grupo") + ").");
                }
            }
        }
        if (ccbPorGrupos) {
            long gruposCcbHabilitados = orEmpty(req.gruposCcb21()).stream()
                    .filter(g -> g != null && g.titulo() != null && !g.titulo().isBlank())
                    .filter(g -> g.habilitado() == null || Boolean.TRUE.equals(g.habilitado()))
                    .count();
            if (gruposCcbHabilitados == 0) {
                throw new DomainValidationException(
                        "El Anexo 2.1 está organizado por áreas/bloques y requiere al menos un grupo CCB habilitado.");
            }
        }

        // Validación 2.2 Competencias y Formas de Evaluación
        boolean desarrolla22 = resolverDesarrollaCompetencias22(req);
        if (desarrolla22) {
            TipoSeccionEstandar22 tipo22 = resolverTipoSeccion22(req, true);
            TipoEvaluacionEstandar22 eval22 = resolverTipoEvaluacion22(req, tipo22);
            if (eval22 == TipoEvaluacionEstandar22.NINGUNA) {
                throw new DomainValidationException("Debe seleccionar un método de evaluación válido para la Sección 2.2.");
            }

            List<GuardarEstandarRequest.FormaEvaluacion22Request> formasValidas = orEmpty(req.formasEvaluacion22()).stream()
                    .filter(f -> f != null && f.nombre() != null && !f.nombre().isBlank())
                    .toList();

            Set<String> codigosFormaDeclarados = new HashSet<>();
            if (!formasValidas.isEmpty()) {
                Map<String, List<GuardarEstandarRequest.EscalaItemRequest>> escalasPlanasPorForma = new HashMap<>();
                for (GuardarEstandarRequest.EscalaItemRequest e : orEmpty(req.escalas())) {
                    if (e != null && e.etiqueta() != null && !e.etiqueta().isBlank()
                            && e.formaEvaluacionCodigo() != null && !e.formaEvaluacionCodigo().isBlank()) {
                        escalasPlanasPorForma.computeIfAbsent(normalizarCodigoLookup(e.formaEvaluacionCodigo()), k -> new ArrayList<>()).add(e);
                    }
                }
                for (GuardarEstandarRequest.FormaEvaluacion22Request f : formasValidas) {
                    String baseCod = f.codigo() != null && !f.codigo().isBlank()
                            ? normalizarCodigoLookup(f.codigo())
                            : normalizarCodigo(f.nombre());
                    String codUnico = hacerCodigoUnico(baseCod, codigosFormaDeclarados);
                    long escalasNested = orEmpty(f.escalas()).stream()
                            .filter(e -> e != null && e.etiqueta() != null && !e.etiqueta().isBlank())
                            .count();
                    long escalasPlanas = escalasPlanasPorForma.getOrDefault(codUnico, List.of()).size();
                    if (escalasNested + escalasPlanas == 0) {
                        throw new DomainValidationException(
                                "La forma de evaluación \"" + f.nombre().trim() + "\" debe tener al menos una opción/nivel de escala.");
                    }
                }
                for (String codRef : escalasPlanasPorForma.keySet()) {
                    if (!codigosFormaDeclarados.contains(codRef)) {
                        throw new DomainValidationException(
                                "Se envió una escala asociada a una forma de evaluación inexistente: " + codRef);
                    }
                }
            } else {
                long escalasValidas = orEmpty(req.escalas()).stream()
                        .filter(e -> e != null && e.etiqueta() != null && !e.etiqueta().isBlank())
                        .count();
                if (escalasValidas == 0) {
                    throw new DomainValidationException("La Sección 2.2 requiere al menos una opción/nivel de evaluación.");
                }
            }

            boolean agrupa22 = req.agrupaCompetencias22() == null || Boolean.TRUE.equals(req.agrupaCompetencias22());
            if (!agrupa22) {
                List<GuardarEstandarRequest.Item22Request> itemsTodos = orEmpty(req.grupos22()).stream()
                        .filter(Objects::nonNull)
                        .flatMap(g -> orEmpty(g.items()).stream())
                        .filter(i -> i != null && i.enunciado() != null && !i.enunciado().isBlank())
                        .toList();
                if (itemsTodos.isEmpty()) {
                    throw new DomainValidationException("La Sección 2.2 requiere al menos un ítem o pregunta.");
                }
                validarFormasEnItems(itemsTodos, codigosFormaDeclarados, codigosFormaExistentes, formasValidas.size());
            } else {
                List<GuardarEstandarRequest.Grupo22Request> gruposHabilitados = orEmpty(req.grupos22()).stream()
                        .filter(g -> g != null && g.titulo() != null && !g.titulo().isBlank())
                        .filter(g -> g.habilitado() == null || Boolean.TRUE.equals(g.habilitado()))
                        .toList();
                if (gruposHabilitados.isEmpty()) {
                    throw new DomainValidationException("La Sección 2.2 requiere al menos un bloque o eje habilitado.");
                }

                for (GuardarEstandarRequest.Grupo22Request g : gruposHabilitados) {
                    List<GuardarEstandarRequest.Item22Request> itemsValidos = orEmpty(g.items()).stream()
                            .filter(i -> i != null && i.enunciado() != null && !i.enunciado().isBlank())
                            .toList();
                    if (itemsValidos.isEmpty()) {
                        throw new DomainValidationException(
                                "El bloque/eje habilitado \"" + g.titulo().trim() + "\" debe tener al menos un ítem o pregunta.");
                    }
                    validarFormasEnItems(itemsValidos, codigosFormaDeclarados, codigosFormaExistentes, formasValidas.size());
                }
            }
        }

        // Validación 2.3 y 2.4 (Sección 3)
        boolean hab311 = req.habilitar311() == null || Boolean.TRUE.equals(req.habilitar311());
        boolean hab312 = req.habilitar312() == null || Boolean.TRUE.equals(req.habilitar312());
        boolean practicaPorGrupos = Boolean.TRUE.equals(req.practicaDistribuidaEnGrupos());

        if (req.horasMinimasTotal311() != null && req.horasMinimasTotal311() < 0) {
            throw new DomainValidationException("Las horas mínimas globales del punto 3.1.1 no pueden ser negativas.");
        }
        if (req.horasMinimasTotal312() != null && req.horasMinimasTotal312() < 0) {
            throw new DomainValidationException("Las horas mínimas globales del punto 3.1.2 no pueden ser negativas.");
        }
        for (GuardarEstandarRequest.AreaCargaHorariaRequest a : orEmpty(req.areasCargaHoraria())) {
            if (a != null && a.horasMinimasCarrera() != null && a.horasMinimasCarrera() < 0) {
                throw new DomainValidationException(
                        "Las horas mínimas de carrera no pueden ser negativas (" + (a.nombre() != null ? a.nombre() : "fila") + ").");
            }
        }
        for (GuardarEstandarRequest.GrupoPractica24Request g : orEmpty(req.gruposPractica24())) {
            if (g == null) {
                continue;
            }
            for (GuardarEstandarRequest.AreaCargaHorariaRequest a : orEmpty(g.items())) {
                if (a != null && a.horasMinimasCarrera() != null && a.horasMinimasCarrera() < 0) {
                    throw new DomainValidationException(
                            "Las horas mínimas de formación práctica no pueden ser negativas ("
                                    + (a.nombre() != null ? a.nombre() : "ítem") + ").");
                }
            }
        }

        if (hab311 && !ccbPorGrupos) {
            long areasHabilitadas311 = orEmpty(req.areasCargaHoraria()).stream()
                    .filter(a -> a != null && a.nombre() != null && !a.nombre().isBlank())
                    .filter(a -> a.habilitada() == null || Boolean.TRUE.equals(a.habilitada()))
                    .filter(a -> a.tipoSeccion() == null || a.tipoSeccion() == TipoSeccionCargaHoraria.CARGA_TOTAL_311)
                    .count();
            if (areasHabilitadas311 == 0 && req.horasMinimasTotal311() == null) {
                throw new DomainValidationException(
                        "La Sección 3.1.1 está habilitada y requiere al menos un bloque o área temática activa o una carga horaria mínima total.");
            }
        }
        if (hab312) {
            if (practicaPorGrupos) {
                long itemsPracticaHabilitados = orEmpty(req.gruposPractica24()).stream()
                        .filter(g -> g != null && g.titulo() != null && !g.titulo().isBlank())
                        .filter(g -> g.habilitado() == null || Boolean.TRUE.equals(g.habilitado()))
                        .flatMap(g -> orEmpty(g.items()).stream())
                        .filter(a -> a != null && a.nombre() != null && !a.nombre().isBlank())
                        .filter(a -> a.habilitada() == null || Boolean.TRUE.equals(a.habilitada()))
                        .count();
                if (itemsPracticaHabilitados == 0) {
                    throw new DomainValidationException(
                            "El Anexo 2.4 está distribuido en grupos y requiere al menos un grupo habilitado con un ítem activo.");
                }
            } else {
                long areasHabilitadas312 = orEmpty(req.areasCargaHoraria()).stream()
                        .filter(a -> a != null && a.nombre() != null && !a.nombre().isBlank())
                        .filter(a -> a.habilitada() == null || Boolean.TRUE.equals(a.habilitada()))
                        .filter(a -> a.tipoSeccion() == TipoSeccionCargaHoraria.PRACTICA_312)
                        .count();
                if (areasHabilitadas312 == 0 && orEmpty(req.areasCargaHoraria()).stream()
                        .anyMatch(a -> a != null && a.tipoSeccion() == TipoSeccionCargaHoraria.PRACTICA_312)) {
                    throw new DomainValidationException(
                            "La Sección 3.1.2 está habilitada y requiere al menos una modalidad o área práctica activa.");
                }
            }
        }
    }

    private void validarFormasEnItems(
            List<GuardarEstandarRequest.Item22Request> items,
            Set<String> codigosFormaDeclarados,
            Map<UUID, String> codigosFormaExistentes,
            int cantidadFormas
    ) {
        if (cantidadFormas == 0) {
            return;
        }
        for (GuardarEstandarRequest.Item22Request it : items) {
            if (it.formaEvaluacionCodigo() != null && !it.formaEvaluacionCodigo().isBlank()) {
                String codRef = normalizarCodigoLookup(it.formaEvaluacionCodigo());
                if (!codigosFormaDeclarados.contains(codRef)) {
                    throw new DomainValidationException(
                            "El ítem \"" + it.enunciado().trim()
                                    + "\" referencia una forma de evaluación inexistente: " + it.formaEvaluacionCodigo());
                }
            } else if (it.formaEvaluacionId() != null) {
                String codExistente = codigosFormaExistentes.get(it.formaEvaluacionId());
                if (codExistente == null || !codigosFormaDeclarados.contains(codExistente)) {
                    throw new DomainValidationException(
                            "El ítem \"" + it.enunciado().trim()
                                    + "\" referencia un ID de forma de evaluación desconocido: " + it.formaEvaluacionId());
                }
            } else if (cantidadFormas > 1) {
                throw new DomainValidationException(
                        "Debe asignar una forma de evaluación al ítem \"" + it.enunciado().trim() + "\".");
            }
        }
    }

    private boolean resolverDesarrollaCompetencias22(GuardarEstandarRequest req) {
        if (req.desarrollaCompetencias22() != null) {
            return Boolean.TRUE.equals(req.desarrollaCompetencias22());
        }
        return req.tipoSeccion22() != TipoSeccionEstandar22.NINGUNA;
    }

    private Integer normalizarHorasMinimas(Integer val) {
        if (val == null || val <= 0) {
            return null;
        }
        return val;
    }

    private TipoSeccionEstandar22 resolverTipoSeccion22(GuardarEstandarRequest req, boolean desarrolla22) {
        if (!desarrolla22) {
            return TipoSeccionEstandar22.NINGUNA;
        }
        if (req.tipoSeccion22() != null && req.tipoSeccion22() != TipoSeccionEstandar22.NINGUNA) {
            return req.tipoSeccion22();
        }
        return TipoSeccionEstandar22.COMPETENCIAS;
    }

    private TipoEvaluacionEstandar22 resolverTipoEvaluacion22(GuardarEstandarRequest req, TipoSeccionEstandar22 tipo22) {
        if (tipo22 == TipoSeccionEstandar22.NINGUNA) {
            return TipoEvaluacionEstandar22.NINGUNA;
        }
        if (req.tipoEvaluacion22() != null && req.tipoEvaluacion22() != TipoEvaluacionEstandar22.NINGUNA) {
            return req.tipoEvaluacion22();
        }
        return tipo22 == TipoSeccionEstandar22.EJES
                ? TipoEvaluacionEstandar22.ESCALA_UNICA
                : TipoEvaluacionEstandar22.MATRIZ_MULTIPLE;
    }

    private void validarPermisoGestionCarrera(CarreraJpaEntity carrera) {
        if (authenticatedUserProvider == null || carrera == null) {
            return;
        }
        Optional<User> userOpt = authenticatedUserProvider.getAuthenticatedUser();
        if (userOpt.isEmpty()) {
            return;
        }
        User user = userOpt.get();
        boolean esAeaOSga = tieneRol(user, "AEA")
                || tieneRol(user, "ADMIN_SISTEMA")
                || tieneRol(user, "SECRETARIA_ACADEMICA");
        if (esAeaOSga) {
            return;
        }
        boolean esDirectorEscuela = tieneRol(user, "DIRECTOR_ESCUELA");
        if (!esDirectorEscuela) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo usuarios AEA, Administración del Sistema, Secretaría Académica o Directores de Escuela pueden gestionar estándares.");
        }
        UUID userUaId = user.getUnidadAcademicaId();
        UUID carreraUaId = carrera.getUnidadAcademica() != null ? carrera.getUnidadAcademica().getId() : null;
        if (userUaId == null || !userUaId.equals(carreraUaId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Acceso denegado: el estándar pertenece a una carrera fuera de su Unidad Académica.");
        }
    }

    private UUID resolverUaSiSoloDirectorEscuela() {
        if (authenticatedUserProvider == null) {
            return null;
        }
        Optional<User> userOpt = authenticatedUserProvider.getAuthenticatedUser();
        if (userOpt.isEmpty()) {
            return null;
        }
        User user = userOpt.get();
        if (tieneRol(user, "AEA") || tieneRol(user, "ADMIN_SISTEMA")) {
            return null;
        }
        if (tieneRol(user, "DIRECTOR_ESCUELA")) {
            return user.getUnidadAcademicaId();
        }
        return null;
    }

    private boolean tieneRol(User user, String code) {
        return user.getRoles() != null && user.getRoles().stream()
                .anyMatch(r -> r != null && code.equalsIgnoreCase(r.getCode()));
    }

    private String siguienteNombreVersion(String nombreActual) {
        String base = nombreActual != null ? nombreActual.trim() : "Estándar";
        Matcher m = VERSION_SUFFIX_PATTERN.matcher(base);
        if (m.matches()) {
            int nextVer = Integer.parseInt(m.group(2)) + 1;
            String candidate = m.group(1).trim() + " (v" + nextVer + ")";
            return candidate.length() > 180 ? candidate.substring(0, 180) : candidate;
        }
        String candidate = base + " (v2)";
        return candidate.length() > 180 ? candidate.substring(0, 180) : candidate;
    }

    private String normalizarCodigo(String raw) {
        return normalizarCodigo(raw, 50);
    }

    private String normalizarCodigoLookup(String raw) {
        return normalizarCodigo(raw, 60);
    }

    private String normalizarCodigo(String raw, int maxLen) {
        String norm = Normalizer.normalize(raw == null ? "" : raw, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (norm.length() > maxLen) {
            norm = norm.substring(0, maxLen).replaceAll("_+$", "");
        }
        return norm.isEmpty() ? "ITEM" : norm;
    }

    private String hacerCodigoUnico(String base, Set<String> usados) {
        String candidate = base;
        int idx = 2;
        while (usados.contains(candidate)) {
            String suffix = "_" + idx;
            String prefix = base.length() + suffix.length() > 60
                    ? base.substring(0, 60 - suffix.length()).replaceAll("_+$", "")
                    : base;
            candidate = (prefix.isEmpty() ? "ITEM" : prefix) + suffix;
            idx++;
        }
        usados.add(candidate);
        return candidate;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncar(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() > maxLen ? value.substring(0, maxLen) : value;
    }

    private <T> List<T> orEmpty(List<T> list) {
        return list != null ? list : List.of();
    }
}
