package com.undec.acreditacion.infrastructure.estandares.service;

import com.undec.acreditacion.domain.entities.EstadoVigenciaEstandar;
import com.undec.acreditacion.domain.entities.ModoSeccion311;
import com.undec.acreditacion.domain.entities.ModoSeccion312;
import com.undec.acreditacion.domain.entities.Role;
import com.undec.acreditacion.domain.entities.TipoEvaluacionEstandar22;
import com.undec.acreditacion.domain.entities.TipoSeccionCargaHoraria;
import com.undec.acreditacion.domain.entities.TipoSeccionEstandar22;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.estandares.dto.EstandarDetalleDto;
import com.undec.acreditacion.infrastructure.estandares.dto.GuardarEstandarRequest;
import com.undec.acreditacion.infrastructure.estandares.persistence.*;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCarreraRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.UnidadAcademicaJpaEntity;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EstandarCuatroAnexosServiceTest {

    @Mock private SpringDataEstandarRepository estandarRepository;
    @Mock private SpringDataEstandarEscalaEvaluacionRepository escalaRepository;
    @Mock private SpringDataEstandarGrupo22Repository grupoRepository;
    @Mock private SpringDataEstandarItem22Repository itemRepository;
    @Mock private SpringDataEstandarAreaCargaHorariaRepository areaRepository;
    @Mock private SpringDataEstandarCcbGrupoRepository ccbGrupoRepository;
    @Mock private SpringDataEstandarCcbItemRepository ccbItemRepository;
    @Mock private SpringDataEstandarFormaEvaluacion22Repository formaEvaluacion22Repository;
    @Mock private SpringDataEstandarPracticaGrupo24Repository practicaGrupo24Repository;
    @Mock private SpringDataCarreraRepository carreraRepository;
    @Mock private SpringDataPlanEstudioFt001Repository planRepository;
    @Mock private AuthenticatedUserProvider authenticatedUserProvider;

    private Map<UUID, EstandarJpaEntity> estandaresStore;
    private Map<UUID, EstandarEscalaEvaluacionJpaEntity> escalasStore;
    private Map<UUID, EstandarGrupo22JpaEntity> grupos22Store;
    private Map<UUID, EstandarItem22JpaEntity> items22Store;
    private Map<UUID, EstandarAreaCargaHorariaJpaEntity> areasStore;
    private Map<UUID, EstandarCcbGrupoJpaEntity> ccbGruposStore;
    private Map<UUID, EstandarCcbItemJpaEntity> ccbItemsStore;
    private Map<UUID, EstandarFormaEvaluacion22JpaEntity> formasStore;
    private Map<UUID, EstandarPracticaGrupo24JpaEntity> practicaGrupos24Store;

    private EstandarService service;

    @BeforeEach
    void setUp() {
        estandaresStore = new ConcurrentHashMap<>();
        escalasStore = new ConcurrentHashMap<>();
        grupos22Store = new ConcurrentHashMap<>();
        items22Store = new ConcurrentHashMap<>();
        areasStore = new ConcurrentHashMap<>();
        ccbGruposStore = new ConcurrentHashMap<>();
        ccbItemsStore = new ConcurrentHashMap<>();
        formasStore = new ConcurrentHashMap<>();
        practicaGrupos24Store = new ConcurrentHashMap<>();

        wireInMemoryStores();

        service = new EstandarService(
                estandarRepository,
                escalaRepository,
                grupoRepository,
                itemRepository,
                areaRepository,
                ccbGrupoRepository,
                ccbItemRepository,
                formaEvaluacion22Repository,
                practicaGrupo24Repository,
                carreraRepository,
                planRepository,
                authenticatedUserProvider
        );
    }

    @Test
    @DisplayName("Crea estándar completo con 2.1 CCB, 2.2 formas por ítem, 2.3 espejo y duración mínima, y 2.4 jerárquico")
    void debeCrearEstandarCompletoConCcb21FormasPorItem22Minimos23YGruposPractica24() {
        CarreraJpaEntity carrera = buildCarrera("Ingeniería en Sistemas de Información", "ISI");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        GuardarEstandarRequest req = buildRequestCompletoSistemas(carrera.getId());

        EstandarDetalleDto res = service.crear(req);

        assertEquals("Res. Ministerial 1560/21 — Ingeniería en Sistemas", res.nombre());
        assertEquals("Estándar CONEAU para acreditación de Ingeniería en Sistemas.", res.descripcion());
        assertEquals(5, res.duracionMinimaAnios());
        assertTrue(res.ccbOrganizadosPorGrupos());
        assertTrue(res.desarrollaCompetencias22());
        assertTrue(res.agrupaCompetencias22());
        assertTrue(res.practicaDistribuidaEnGrupos());
        assertEquals(3600, res.horasMinimasTotal311());
        assertEquals(750, res.horasMinimasTotal312());
        assertEquals(EstadoVigenciaEstandar.VIGENTE, res.estadoVigencia());

        // 2.1 CCB
        assertEquals(2, res.gruposCcb21().size());
        EstandarDetalleDto.GrupoCcb21Dto cb = res.gruposCcb21().get(0);
        assertEquals("CIENCIAS_BASICAS", cb.codigo());
        assertEquals(750, cb.horasMinimasCarrera());
        assertEquals(2, cb.items().size());
        assertEquals("Matemática", cb.items().get(0).titulo());
        EstandarDetalleDto.GrupoCcb21Dto tb = res.gruposCcb21().get(1);
        assertEquals("TECNOLOGIAS_BASICAS", tb.codigo());
        assertEquals(545, tb.horasMinimasCarrera());
        assertEquals(1, tb.items().size());

        // 2.2 Formas de evaluación distintas asignadas por ítem (con códigos de escala superpuestos)
        assertEquals(2, res.formasEvaluacion22().size());
        EstandarDetalleDto.FormaEvaluacion22Dto formaProf = res.formasEvaluacion22().get(0);
        EstandarDetalleDto.FormaEvaluacion22Dto formaMat = res.formasEvaluacion22().get(1);
        assertEquals("ESCALA_PROFUNDIDAD", formaProf.codigo());
        assertEquals(4, formaProf.escalas().size());
        assertEquals("MATRIZ_COMPETENCIA", formaMat.codigo());
        assertEquals(4, formaMat.escalas().size());
        assertEquals(formaProf.id(), formaProf.escalas().get(0).formaEvaluacionId());
        assertEquals(formaMat.id(), formaMat.escalas().get(0).formaEvaluacionId());

        assertEquals(1, res.grupos22().size());
        assertEquals(2, res.grupos22().get(0).items().size());
        EstandarDetalleDto.Item22Dto item1 = res.grupos22().get(0).items().get(0);
        EstandarDetalleDto.Item22Dto item2 = res.grupos22().get(0).items().get(1);
        assertEquals(formaProf.id(), item1.formaEvaluacionId());
        assertEquals("ESCALA_PROFUNDIDAD", item1.formaEvaluacionCodigo());
        assertEquals(formaMat.id(), item2.formaEvaluacionId());
        assertEquals("MATRIZ_COMPETENCIA", item2.formaEvaluacionCodigo());

        // 2.4 Grupos de formación práctica
        assertEquals(2, res.gruposPractica24().size());
        assertEquals(2, res.gruposPractica24().get(0).items().size());
        assertEquals(200, res.gruposPractica24().get(0).items().get(0).horasMinimasCarrera());
        assertEquals(150, res.gruposPractica24().get(0).items().get(1).horasMinimasCarrera());
        assertEquals(1, res.gruposPractica24().get(1).items().size());
        assertEquals(200, res.gruposPractica24().get(1).items().get(0).horasMinimasCarrera());

        // Registros espejo en estandar_area_carga_horaria
        List<EstandarAreaCargaHorariaJpaEntity> espejo311 = areasStore.values().stream()
                .filter(a -> a.getTipoSeccion() == TipoSeccionCargaHoraria.CARGA_TOTAL_311)
                .sorted(Comparator.comparingInt(EstandarAreaCargaHorariaJpaEntity::getOrden))
                .toList();
        assertEquals(2, espejo311.size());
        assertNotNull(espejo311.get(0).getCcbGrupo());
        assertEquals(cb.id(), espejo311.get(0).getCcbGrupo().getId());
        assertEquals(750, espejo311.get(0).getHorasMinimasCarrera());
        assertEquals(tb.id(), espejo311.get(1).getCcbGrupo().getId());
        assertEquals(545, espejo311.get(1).getHorasMinimasCarrera());

        List<EstandarAreaCargaHorariaJpaEntity> espejo312 = areasStore.values().stream()
                .filter(a -> a.getTipoSeccion() == TipoSeccionCargaHoraria.PRACTICA_312)
                .toList();
        assertEquals(3, espejo312.size());
        assertTrue(espejo312.stream().allMatch(a -> a.getPracticaGrupo24() != null));
        Set<UUID> grupo24Ids = Set.of(
                res.gruposPractica24().get(0).id(),
                res.gruposPractica24().get(1).id()
        );
        assertTrue(espejo312.stream().allMatch(a -> grupo24Ids.contains(a.getPracticaGrupo24().getId())));
    }

    @Test
    @DisplayName("Review Focus #2: degrada VIGENTE anterior y soporta los 3 checkboxes desactivados sin NPE")
    void debeDegradarVigenteAnteriorYSoportarCheckboxesDesactivados() {
        CarreraJpaEntity carrera = buildCarrera("Licenciatura en Economía", "LECO");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        EstandarDetalleDto primero = service.crear(buildRequestCompletoSistemas(carrera.getId()));
        assertEquals(EstadoVigenciaEstandar.VIGENTE, primero.estadoVigencia());
        clearInvocations(estandarRepository);

        GuardarEstandarRequest segundoReq = new GuardarEstandarRequest(
                carrera.getId(),
                "Estándar Simplificado 2026",
                "RM 900/26",
                "Solo carga horaria mínima total.",
                2026,
                EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.NINGUNA,
                TipoEvaluacionEstandar22.NINGUNA,
                null,
                "Sin agrupamientos ni competencias.",
                4,
                false,
                false,
                false,
                false,
                true,
                ModoSeccion311.AREAS_TEMATICAS,
                2600,
                true,
                ModoSeccion312.AREAS_PRACTICAS,
                300,
                null,
                null,
                null,
                null,
                null,
                null
        );

        EstandarDetalleDto segundo = service.crear(segundoReq);

        assertEquals(EstadoVigenciaEstandar.NO_VIGENTE, estandaresStore.get(primero.id()).getEstadoVigencia());
        assertEquals(EstadoVigenciaEstandar.VIGENTE, segundo.estadoVigencia());
        assertEquals(TipoSeccionEstandar22.NINGUNA, segundo.tipoSeccion22());
        assertEquals(TipoEvaluacionEstandar22.NINGUNA, segundo.tipoEvaluacion22());
        assertFalse(segundo.ccbOrganizadosPorGrupos());
        assertFalse(segundo.desarrollaCompetencias22());
        assertFalse(segundo.practicaDistribuidaEnGrupos());
        assertEquals(4, segundo.duracionMinimaAnios());
        assertEquals(2600, segundo.horasMinimasTotal311());
        assertEquals(300, segundo.horasMinimasTotal312());
        assertTrue(segundo.gruposCcb21().isEmpty());
        assertTrue(segundo.formasEvaluacion22().isEmpty());
        assertTrue(segundo.grupos22().isEmpty());
        assertTrue(segundo.gruposPractica24().isEmpty());

        InOrder inOrder = inOrder(estandarRepository);
        inOrder.verify(estandarRepository).save(argThat(e -> e.getId().equals(primero.id()) && e.getEstadoVigencia() == EstadoVigenciaEstandar.NO_VIGENTE));
        inOrder.verify(estandarRepository).flush();
        inOrder.verify(estandarRepository).save(argThat(e -> e.getId().equals(segundo.id()) && e.getEstadoVigencia() == EstadoVigenciaEstandar.VIGENTE));
    }

    @Test
    @DisplayName("Con desarrollaCompetencias22 = true y agrupaCompetencias22 = false crea un único grupo por defecto")
    void debeCrearGrupoUnicoPorDefectoCuandoDesarrollaCompetenciasSinAgrupar() {
        CarreraJpaEntity carrera = buildCarrera("Ingeniería Mecatrónica", "IMEC");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        GuardarEstandarRequest req = new GuardarEstandarRequest(
                carrera.getId(),
                "Estándar Mecatrónica",
                "RM 1254/18",
                null,
                2026,
                EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.EJES,
                TipoEvaluacionEstandar22.ESCALA_UNICA,
                "Evaluar cada eje.",
                null,
                5,
                false,
                true,
                false,
                false,
                true,
                ModoSeccion311.BLOQUES_CURRICULARES,
                3600,
                true,
                ModoSeccion312.MODALIDADES_PRACTICAS,
                750,
                List.of(),
                List.of(
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                1, "PROFUNDIDAD", "Grado de profundidad", null,
                                List.of(
                                        new GuardarEstandarRequest.EscalaItemRequest(1, "NINGUNA", "Ninguna", null, true, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(2, "ALTO", "Alto", null, false, null)
                                )),
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                2, "COMPETENCIA", "Nivel de competencia", null,
                                List.of(
                                        new GuardarEstandarRequest.EscalaItemRequest(1, "OBSERVA", "Observa", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(2, "EJECUTA", "Ejecuta", null, false, null)
                                ))
                ),
                List.of(),
                List.of(
                        new GuardarEstandarRequest.Grupo22Request(
                                1, null, null, null, true,
                                List.of(new GuardarEstandarRequest.Item22Request(1, "Eje transversal 1", null, "PROFUNDIDAD"))),
                        new GuardarEstandarRequest.Grupo22Request(
                                2, "OTRO", "Ignorado al consolidar", null, true,
                                List.of(new GuardarEstandarRequest.Item22Request(2, "Competencia transversal 2", null, "COMPETENCIA")))
                ),
                List.of(),
                List.of()
        );

        EstandarDetalleDto res = service.crear(req);

        assertTrue(res.desarrollaCompetencias22());
        assertFalse(res.agrupaCompetencias22());
        assertEquals(1, res.grupos22().size());
        EstandarDetalleDto.Grupo22Dto unico = res.grupos22().get(0);
        assertEquals("GRUPO_UNICO", unico.codigo());
        assertEquals("Grupo único", unico.titulo());
        assertTrue(unico.habilitado());
        assertEquals(2, unico.items().size());
        assertEquals("PROFUNDIDAD", unico.items().get(0).formaEvaluacionCodigo());
        assertNotNull(unico.items().get(0).formaEvaluacionId());
        assertEquals("COMPETENCIA", unico.items().get(1).formaEvaluacionCodigo());
        assertNotNull(unico.items().get(1).formaEvaluacionId());
        assertNotEquals(unico.items().get(0).formaEvaluacionId(), unico.items().get(1).formaEvaluacionId());
    }

    @Test
    @DisplayName("crearNuevaVersion clona 2.1 CCB, 2.2 formas+escalas+grupos+ítems con forma, 2.3 mínimos y 2.4 grupos+ítems")
    void debeClonarEstructuraCompletaEnCrearNuevaVersion() {
        CarreraJpaEntity carrera = buildCarrera("Ingeniería en Sistemas de Información", "ISI");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        EstandarDetalleDto origen = service.crear(buildRequestCompletoSistemas(carrera.getId()));

        EstandarDetalleDto nueva = service.crearNuevaVersion(origen.id());

        assertNotEquals(origen.id(), nueva.id());
        assertEquals("Res. Ministerial 1560/21 — Ingeniería en Sistemas (v2)", nueva.nombre());
        assertEquals(EstadoVigenciaEstandar.NO_VIGENTE, estandaresStore.get(origen.id()).getEstadoVigencia());
        assertEquals(EstadoVigenciaEstandar.VIGENTE, nueva.estadoVigencia());
        assertEquals(origen.descripcion(), nueva.descripcion());
        assertEquals(5, nueva.duracionMinimaAnios());
        assertEquals(3600, nueva.horasMinimasTotal311());
        assertEquals(750, nueva.horasMinimasTotal312());

        // 2.1 cloned with new IDs
        assertEquals(2, nueva.gruposCcb21().size());
        assertNotEquals(origen.gruposCcb21().get(0).id(), nueva.gruposCcb21().get(0).id());
        assertEquals(2, nueva.gruposCcb21().get(0).items().size());
        assertEquals(750, nueva.gruposCcb21().get(0).horasMinimasCarrera());

        // 2.2 formas, escalas and item links cloned pointing to NEW formas
        assertEquals(2, nueva.formasEvaluacion22().size());
        UUID origenForma1Id = origen.formasEvaluacion22().get(0).id();
        UUID nuevaForma1Id = nueva.formasEvaluacion22().get(0).id();
        UUID nuevaForma2Id = nueva.formasEvaluacion22().get(1).id();
        assertNotEquals(origenForma1Id, nuevaForma1Id);
        assertEquals(4, nueva.formasEvaluacion22().get(0).escalas().size());
        assertEquals(4, nueva.formasEvaluacion22().get(1).escalas().size());
        assertEquals(nuevaForma1Id, nueva.grupos22().get(0).items().get(0).formaEvaluacionId());
        assertEquals(nuevaForma2Id, nueva.grupos22().get(0).items().get(1).formaEvaluacionId());

        // 2.3 mirror rows regenerated pointing to NEW CCB groups
        List<EstandarDetalleDto.AreaCargaHorariaDto> areas311 = nueva.areasCargaHoraria().stream()
                .filter(a -> a.tipoSeccion() == TipoSeccionCargaHoraria.CARGA_TOTAL_311)
                .toList();
        assertEquals(2, areas311.size());
        assertEquals(nueva.gruposCcb21().get(0).id(), areas311.get(0).ccbGrupoId());

        // 2.4 groups and items cloned with NEW IDs
        assertEquals(2, nueva.gruposPractica24().size());
        assertNotEquals(origen.gruposPractica24().get(0).id(), nueva.gruposPractica24().get(0).id());
        assertEquals(2, nueva.gruposPractica24().get(0).items().size());
        assertEquals(200, nueva.gruposPractica24().get(0).items().get(0).horasMinimasCarrera());
        assertEquals(1, nueva.gruposPractica24().get(1).items().size());
        assertEquals(nueva.gruposPractica24().get(1).id(), nueva.gruposPractica24().get(1).items().get(0).practicaGrupo24Id());
    }

    @Test
    @DisplayName("Valida duración mínima > 0, forma inválida en ítem 2.2 y preserva vínculo por ID al actualizar")
    void debeValidarFormasYDuracionYRelinkearPorIdAlActualizar() {
        CarreraJpaEntity carrera = buildCarrera("Ingeniería en Sistemas", "ISI");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        // Invalid duration <= 0
        GuardarEstandarRequest duracionInvalida = new GuardarEstandarRequest(
                carrera.getId(), "Duración 0", "RM 1/26", null, 2026, EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.NINGUNA, TipoEvaluacionEstandar22.NINGUNA, null, null,
                0, false, false, false, false,
                true, ModoSeccion311.AREAS_TEMATICAS, 2600,
                false, ModoSeccion312.AREAS_PRACTICAS, null,
                List.of(), List.of(), List.of(), List.of(), List.of(), List.of()
        );
        assertThrows(DomainValidationException.class, () -> service.crear(duracionInvalida));

        // Invalid formaEvaluacionCodigo on item 2.2
        GuardarEstandarRequest formaInexistente = new GuardarEstandarRequest(
                carrera.getId(), "Forma inválida", "RM 2/26", null, 2026, EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.COMPETENCIAS, TipoEvaluacionEstandar22.MATRIZ_MULTIPLE, null, null,
                5, false, true, true, false,
                true, ModoSeccion311.AREAS_TEMATICAS, 2600,
                false, ModoSeccion312.AREAS_PRACTICAS, null,
                List.of(),
                List.of(new GuardarEstandarRequest.FormaEvaluacion22Request(
                        1, "FORMA_A", "Forma A", null,
                        List.of(new GuardarEstandarRequest.EscalaItemRequest(1, "SI", "Sí", null, false, null)))),
                List.of(),
                List.of(new GuardarEstandarRequest.Grupo22Request(
                        1, "G1", "Grupo 1", null, true,
                        List.of(new GuardarEstandarRequest.Item22Request(1, "Item 1", null, "NO_EXISTE")))),
                List.of(),
                List.of()
        );
        assertThrows(DomainValidationException.class, () -> service.crear(formaInexistente));

        // Update passing old formaEvaluacionId without formaEvaluacionCodigo preserves link
        EstandarDetalleDto creado = service.crear(buildRequestCompletoSistemas(carrera.getId()));
        UUID oldForma1Id = creado.formasEvaluacion22().get(0).id();
        UUID oldForma2Id = creado.formasEvaluacion22().get(1).id();

        GuardarEstandarRequest updateConIds = new GuardarEstandarRequest(
                carrera.getId(),
                "Estándar actualizado",
                creado.resolucionMinisterial(),
                "Descripción actualizada",
                2027,
                EstadoVigenciaEstandar.VIGENTE,
                creado.tipoSeccion22(),
                creado.tipoEvaluacion22(),
                creado.instrucciones22(),
                creado.observaciones(),
                5,
                true,
                true,
                true,
                true,
                true,
                creado.modo311(),
                3700,
                true,
                creado.modo312(),
                800,
                buildRequestCompletoSistemas(carrera.getId()).gruposCcb21(),
                buildRequestCompletoSistemas(carrera.getId()).formasEvaluacion22(),
                List.of(),
                List.of(new GuardarEstandarRequest.Grupo22Request(
                        1, "EJES", "Competencias", null, true,
                        List.of(
                                new GuardarEstandarRequest.Item22Request(1, "Ítem A", oldForma1Id, null),
                                new GuardarEstandarRequest.Item22Request(2, "Ítem B", oldForma2Id, null)
                        ))),
                buildRequestCompletoSistemas(carrera.getId()).gruposPractica24(),
                List.of()
        );

        EstandarDetalleDto actualizado = service.actualizar(creado.id(), updateConIds);
        assertEquals("Estándar actualizado", actualizado.nombre());
        assertEquals(3700, actualizado.horasMinimasTotal311());
        assertEquals("ESCALA_PROFUNDIDAD", actualizado.grupos22().get(0).items().get(0).formaEvaluacionCodigo());
        assertEquals("MATRIZ_COMPETENCIA", actualizado.grupos22().get(0).items().get(1).formaEvaluacionCodigo());
        assertNotNull(actualizado.grupos22().get(0).items().get(0).formaEvaluacionId());
        assertNotNull(actualizado.grupos22().get(0).items().get(1).formaEvaluacionId());
    }

    @Test
    @DisplayName("Preserva códigos _2 de formas de evaluación con prefijo largo (>50 chars) al crear, actualizar y versionar")
    void debePreservarCodigosSufijadosDeFormasLargasEnCrearYClonar() {
        CarreraJpaEntity carrera = buildCarrera("Ingeniería en Sistemas", "ISI");
        when(carreraRepository.findById(carrera.getId())).thenReturn(Optional.of(carrera));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAea()));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        String prefijo50 = "FORMA_EVALUACION_CONEAU_EXTENSA_ANEXO_2_2_CRITERIO";
        assertEquals(50, prefijo50.length());
        String codForma1 = prefijo50;
        String codForma2 = prefijo50 + "_2";

        GuardarEstandarRequest req = new GuardarEstandarRequest(
                carrera.getId(),
                "Estándar Formas Largas",
                "RM 1560/21",
                "Prueba de colisión de códigos de forma > 50 caracteres.",
                2026,
                EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.COMPETENCIAS,
                TipoEvaluacionEstandar22.MATRIZ_MULTIPLE,
                null,
                null,
                5,
                false,
                true,
                true,
                false,
                true,
                ModoSeccion311.BLOQUES_CURRICULARES,
                3600,
                false,
                ModoSeccion312.MODALIDADES_PRACTICAS,
                null,
                List.of(),
                List.of(
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                1, codForma1, "Forma de evaluación extensa criterio A", null,
                                List.of(new GuardarEstandarRequest.EscalaItemRequest(1, "BAJO", "Bajo", null, false, null))),
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                2, codForma1, "Forma de evaluación extensa criterio B", null,
                                List.of(new GuardarEstandarRequest.EscalaItemRequest(1, "ALTO", "Alto", null, false, null)))
                ),
                List.of(
                        new GuardarEstandarRequest.EscalaItemRequest(2, "MEDIO", "Medio", null, false, codForma2)
                ),
                List.of(new GuardarEstandarRequest.Grupo22Request(
                        1, "G1", "Competencias", null, true,
                        List.of(
                                new GuardarEstandarRequest.Item22Request(1, "Ítem vinculado a forma 1", null, codForma1),
                                new GuardarEstandarRequest.Item22Request(2, "Ítem vinculado a forma 2", null, codForma2)
                        ))),
                List.of(),
                List.of()
        );

        EstandarDetalleDto creado = service.crear(req);
        assertEquals(2, creado.formasEvaluacion22().size());
        assertEquals(codForma1, creado.formasEvaluacion22().get(0).codigo());
        assertEquals(codForma2, creado.formasEvaluacion22().get(1).codigo());
        assertEquals(2, creado.formasEvaluacion22().get(1).escalas().size());

        EstandarDetalleDto.Item22Dto item1 = creado.grupos22().get(0).items().get(0);
        EstandarDetalleDto.Item22Dto item2 = creado.grupos22().get(0).items().get(1);
        assertEquals(codForma1, item1.formaEvaluacionCodigo());
        assertEquals(creado.formasEvaluacion22().get(0).id(), item1.formaEvaluacionId());
        assertEquals(codForma2, item2.formaEvaluacionCodigo());
        assertEquals(creado.formasEvaluacion22().get(1).id(), item2.formaEvaluacionId());

        // También debe preservar vínculo por ID al actualizar
        GuardarEstandarRequest updatePorId = new GuardarEstandarRequest(
                req.carreraId(), req.nombre(), req.resolucionMinisterial(), req.descripcion(),
                req.anioVigencia(), req.estadoVigencia(), req.tipoSeccion22(), req.tipoEvaluacion22(),
                req.instrucciones22(), req.observaciones(), req.duracionMinimaAnios(),
                req.ccbOrganizadosPorGrupos(), req.desarrollaCompetencias22(), req.agrupaCompetencias22(),
                req.practicaDistribuidaEnGrupos(), req.habilitar311(), req.modo311(), req.horasMinimasTotal311(),
                req.habilitar312(), req.modo312(), req.horasMinimasTotal312(),
                req.gruposCcb21(), req.formasEvaluacion22(), req.escalas(),
                List.of(new GuardarEstandarRequest.Grupo22Request(
                        1, "G1", "Competencias", null, true,
                        List.of(
                                new GuardarEstandarRequest.Item22Request(1, "Ítem 1", item1.formaEvaluacionId(), null),
                                new GuardarEstandarRequest.Item22Request(2, "Ítem 2", item2.formaEvaluacionId(), null)
                        ))),
                req.gruposPractica24(), req.areasCargaHoraria()
        );
        EstandarDetalleDto actualizado = service.actualizar(creado.id(), updatePorId);
        assertEquals(codForma1, actualizado.grupos22().get(0).items().get(0).formaEvaluacionCodigo());
        assertEquals(codForma2, actualizado.grupos22().get(0).items().get(1).formaEvaluacionCodigo());

        // Y crearNuevaVersion debe clonar ambas formas y mantener cada ítem vinculado a su forma exacta
        EstandarDetalleDto clonado = service.crearNuevaVersion(actualizado.id());
        assertEquals(codForma1, clonado.formasEvaluacion22().get(0).codigo());
        assertEquals(codForma2, clonado.formasEvaluacion22().get(1).codigo());
        assertEquals(clonado.formasEvaluacion22().get(0).id(), clonado.grupos22().get(0).items().get(0).formaEvaluacionId());
        assertEquals(clonado.formasEvaluacion22().get(1).id(), clonado.grupos22().get(0).items().get(1).formaEvaluacionId());
        assertEquals(codForma2, clonado.grupos22().get(0).items().get(1).formaEvaluacionCodigo());
    }

    @Test
    @DisplayName("ADMIN_SISTEMA sin rol AEA puede gestionar estándares y listar sin filtro de Director de Escuela")
    void debePermitirAdminSistemaGestionarYListarSinFiltroUa() {
        CarreraJpaEntity carreraUa1 = buildCarrera("Ingeniería en Sistemas", "ISI");
        CarreraJpaEntity carreraUa2 = buildCarrera("Ingeniería Civil", "IC");
        when(carreraRepository.findById(carreraUa1.getId())).thenReturn(Optional.of(carreraUa1));
        when(carreraRepository.findById(carreraUa2.getId())).thenReturn(Optional.of(carreraUa2));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(userAdminSistema(carreraUa1.getUnidadAcademica().getId())));
        when(authenticatedUserProvider.getAuthenticatedUserIdOrNull()).thenReturn(UUID.randomUUID());

        EstandarDetalleDto est1 = assertDoesNotThrow(() -> service.crear(buildRequestCompletoSistemas(carreraUa1.getId())));
        EstandarDetalleDto est2 = assertDoesNotThrow(() -> service.crear(buildRequestCompletoSistemas(carreraUa2.getId())));

        when(estandarRepository.findAllByOrderByActualizadoEnDesc())
                .thenReturn(List.of(estandaresStore.get(est1.id()), estandaresStore.get(est2.id())));

        var listado = service.listar(null, null);
        assertEquals(2, listado.size());

        // También si además tiene DIRECTOR_ESCUELA de otra UA, ADMIN_SISTEMA no debe quedar filtrado ni rechazado
        when(authenticatedUserProvider.getAuthenticatedUser())
                .thenReturn(Optional.of(userAdminSistemaYDirectorEscuela(UUID.randomUUID())));
        assertEquals(2, service.listar(null, null).size());
        assertDoesNotThrow(() -> service.cambiarVigencia(
                est2.id(),
                new com.undec.acreditacion.infrastructure.estandares.dto.CambiarVigenciaEstandarRequest(EstadoVigenciaEstandar.NO_VIGENTE)
        ));
    }

    private GuardarEstandarRequest buildRequestCompletoSistemas(UUID carreraId) {
        return new GuardarEstandarRequest(
                carreraId,
                "Res. Ministerial 1560/21 — Ingeniería en Sistemas",
                "RM 1560/21",
                "Estándar CONEAU para acreditación de Ingeniería en Sistemas.",
                2026,
                EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.COMPETENCIAS,
                TipoEvaluacionEstandar22.MATRIZ_MULTIPLE,
                "Complete según la forma de evaluación de cada ítem.",
                "Anexos I, II y III",
                5,
                true,
                true,
                true,
                true,
                true,
                ModoSeccion311.BLOQUES_CURRICULARES,
                3600,
                true,
                ModoSeccion312.MODALIDADES_PRACTICAS,
                750,
                List.of(
                        new GuardarEstandarRequest.GrupoCcb21Request(
                                1, "CIENCIAS_BASICAS", "Ciencias Básicas de la Ingeniería", "Bloque CB", 750, true,
                                List.of(
                                        new GuardarEstandarRequest.ItemCcb21Request(1, "CB_MAT", "Matemática", "Álgebra y cálculo"),
                                        new GuardarEstandarRequest.ItemCcb21Request(2, "CB_FIS", "Física", "Mecánica y electromagnetismo")
                                )),
                        new GuardarEstandarRequest.GrupoCcb21Request(
                                2, "TECNOLOGIAS_BASICAS", "Tecnologías Básicas", "Bloque TB", 545, true,
                                List.of(
                                        new GuardarEstandarRequest.ItemCcb21Request(1, "TB_ALG", "Algoritmos y Estructuras", null)
                                ))
                ),
                List.of(
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                1, "ESCALA_PROFUNDIDAD", "Grado de profundidad", "Ninguno a Alto",
                                List.of(
                                        new GuardarEstandarRequest.EscalaItemRequest(1, "NINGUNO", "Ninguno", null, true, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(2, "BAJO", "Bajo", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(3, "MEDIO", "Medio", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(4, "ALTO", "Alto", null, false, null)
                                )),
                        new GuardarEstandarRequest.FormaEvaluacion22Request(
                                2, "MATRIZ_COMPETENCIA", "Matriz de desempeño", "Observa/Aprende/Resuelve/Ejecuta",
                                List.of(
                                        new GuardarEstandarRequest.EscalaItemRequest(1, "NINGUNO", "No aplica", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(2, "OBSERVA", "Observa", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(3, "RESUELVE", "Resuelve", null, false, null),
                                        new GuardarEstandarRequest.EscalaItemRequest(4, "EJECUTA", "Ejecuta", null, false, null)
                                ))
                ),
                List.of(),
                List.of(
                        new GuardarEstandarRequest.Grupo22Request(
                                1, "COMP_TECNOLOGICAS", "Competencias Tecnológicas", null, true,
                                List.of(
                                        new GuardarEstandarRequest.Item22Request(1, "Identificar y formular problemas de ingeniería.", null, "ESCALA_PROFUNDIDAD"),
                                        new GuardarEstandarRequest.Item22Request(2, "Diseñar e implementar sistemas de software.", null, "MATRIZ_COMPETENCIA")
                                ))
                ),
                List.of(
                        new GuardarEstandarRequest.GrupoPractica24Request(
                                1, "INSTANCIAS_SUPERVISADAS", "Instancias supervisadas de formación práctica", "Aula y laboratorio", true,
                                List.of(
                                        new GuardarEstandarRequest.AreaCargaHorariaRequest(
                                                TipoSeccionCargaHoraria.PRACTICA_312, 1, "FORM_EXP", "Formación experimental", "Formación experimental", true, 200),
                                        new GuardarEstandarRequest.AreaCargaHorariaRequest(
                                                TipoSeccionCargaHoraria.PRACTICA_312, 2, "RES_PROB", "Resolución de problemas", "Resolución de problemas", true, 150)
                                )),
                        new GuardarEstandarRequest.GrupoPractica24Request(
                                2, "PPS_GRUPO", "Práctica Profesional Supervisada", "Ámbito profesional", true,
                                List.of(
                                        new GuardarEstandarRequest.AreaCargaHorariaRequest(
                                                TipoSeccionCargaHoraria.PRACTICA_312, 3, "PPS", "Práctica profesional supervisada", "PPS", true, 200)
                                ))
                ),
                List.of()
        );
    }

    private void wireInMemoryStores() {
        lenient().when(planRepository.countByEstandarId(any())).thenReturn(0L);

        lenient().when(estandarRepository.save(any())).thenAnswer(inv -> {
            EstandarJpaEntity e = inv.getArgument(0);
            estandaresStore.put(e.getId(), e);
            return e;
        });
        lenient().when(estandarRepository.findById(any())).thenAnswer(inv ->
                Optional.ofNullable(estandaresStore.get(inv.getArgument(0))));
        lenient().when(estandarRepository.findByCarreraIdAndEstadoVigencia(any(), any())).thenAnswer(inv -> {
            UUID cid = inv.getArgument(0);
            EstadoVigenciaEstandar est = inv.getArgument(1);
            return estandaresStore.values().stream()
                    .filter(e -> e.getCarrera() != null && cid.equals(e.getCarrera().getId()) && e.getEstadoVigencia() == est)
                    .findFirst();
        });

        lenient().when(ccbGrupoRepository.save(any())).thenAnswer(inv -> {
            EstandarCcbGrupoJpaEntity g = inv.getArgument(0);
            ccbGruposStore.put(g.getId(), g);
            return g;
        });
        lenient().when(ccbGrupoRepository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return ccbGruposStore.values().stream()
                    .filter(g -> g.getEstandar() != null && eid.equals(g.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarCcbGrupoJpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            List<UUID> removed = ccbGruposStore.values().stream()
                    .filter(g -> g.getEstandar() != null && eid.equals(g.getEstandar().getId()))
                    .map(EstandarCcbGrupoJpaEntity::getId).toList();
            removed.forEach(ccbGruposStore::remove);
            ccbItemsStore.entrySet().removeIf(en -> en.getValue().getCcbGrupo() != null && removed.contains(en.getValue().getCcbGrupo().getId()));
            return null;
        }).when(ccbGrupoRepository).deleteByEstandarId(any());

        lenient().when(ccbItemRepository.saveAll(any())).thenAnswer(inv -> {
            Iterable<EstandarCcbItemJpaEntity> items = inv.getArgument(0);
            List<EstandarCcbItemJpaEntity> saved = new ArrayList<>();
            for (EstandarCcbItemJpaEntity it : items) {
                ccbItemsStore.put(it.getId(), it);
                saved.add(it);
            }
            return saved;
        });
        lenient().when(ccbItemRepository.findByCcbGrupoIdInOrderByOrdenAsc(any())).thenAnswer(inv -> {
            Collection<UUID> ids = inv.getArgument(0);
            return ccbItemsStore.values().stream()
                    .filter(it -> it.getCcbGrupo() != null && ids.contains(it.getCcbGrupo().getId()))
                    .sorted(Comparator.comparingInt(EstandarCcbItemJpaEntity::getOrden))
                    .toList();
        });

        lenient().when(formaEvaluacion22Repository.save(any())).thenAnswer(inv -> {
            EstandarFormaEvaluacion22JpaEntity f = inv.getArgument(0);
            formasStore.put(f.getId(), f);
            return f;
        });
        lenient().when(formaEvaluacion22Repository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return formasStore.values().stream()
                    .filter(f -> f.getEstandar() != null && eid.equals(f.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarFormaEvaluacion22JpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            formasStore.entrySet().removeIf(en -> en.getValue().getEstandar() != null && eid.equals(en.getValue().getEstandar().getId()));
            return null;
        }).when(formaEvaluacion22Repository).deleteByEstandarId(any());

        lenient().when(escalaRepository.saveAll(any())).thenAnswer(inv -> {
            Iterable<EstandarEscalaEvaluacionJpaEntity> list = inv.getArgument(0);
            List<EstandarEscalaEvaluacionJpaEntity> saved = new ArrayList<>();
            for (EstandarEscalaEvaluacionJpaEntity e : list) {
                escalasStore.put(e.getId(), e);
                saved.add(e);
            }
            return saved;
        });
        lenient().when(escalaRepository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return escalasStore.values().stream()
                    .filter(e -> e.getEstandar() != null && eid.equals(e.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarEscalaEvaluacionJpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            escalasStore.entrySet().removeIf(en -> en.getValue().getEstandar() != null && eid.equals(en.getValue().getEstandar().getId()));
            return null;
        }).when(escalaRepository).deleteByEstandarId(any());

        lenient().when(grupoRepository.save(any())).thenAnswer(inv -> {
            EstandarGrupo22JpaEntity g = inv.getArgument(0);
            grupos22Store.put(g.getId(), g);
            return g;
        });
        lenient().when(grupoRepository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return grupos22Store.values().stream()
                    .filter(g -> g.getEstandar() != null && eid.equals(g.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarGrupo22JpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            List<UUID> removed = grupos22Store.values().stream()
                    .filter(g -> g.getEstandar() != null && eid.equals(g.getEstandar().getId()))
                    .map(EstandarGrupo22JpaEntity::getId).toList();
            removed.forEach(grupos22Store::remove);
            items22Store.entrySet().removeIf(en -> en.getValue().getGrupo() != null && removed.contains(en.getValue().getGrupo().getId()));
            return null;
        }).when(grupoRepository).deleteByEstandarId(any());

        lenient().when(itemRepository.saveAll(any())).thenAnswer(inv -> {
            Iterable<EstandarItem22JpaEntity> items = inv.getArgument(0);
            List<EstandarItem22JpaEntity> saved = new ArrayList<>();
            for (EstandarItem22JpaEntity it : items) {
                items22Store.put(it.getId(), it);
                saved.add(it);
            }
            return saved;
        });
        lenient().when(itemRepository.findByGrupoIdInOrderByOrdenAsc(any())).thenAnswer(inv -> {
            Collection<UUID> ids = inv.getArgument(0);
            return items22Store.values().stream()
                    .filter(it -> it.getGrupo() != null && ids.contains(it.getGrupo().getId()))
                    .sorted(Comparator.comparingInt(EstandarItem22JpaEntity::getOrden))
                    .toList();
        });

        lenient().when(practicaGrupo24Repository.save(any())).thenAnswer(inv -> {
            EstandarPracticaGrupo24JpaEntity g = inv.getArgument(0);
            practicaGrupos24Store.put(g.getId(), g);
            return g;
        });
        lenient().when(practicaGrupo24Repository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return practicaGrupos24Store.values().stream()
                    .filter(g -> g.getEstandar() != null && eid.equals(g.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarPracticaGrupo24JpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            practicaGrupos24Store.entrySet().removeIf(en -> en.getValue().getEstandar() != null && eid.equals(en.getValue().getEstandar().getId()));
            return null;
        }).when(practicaGrupo24Repository).deleteByEstandarId(any());

        lenient().when(areaRepository.saveAll(any())).thenAnswer(inv -> {
            Iterable<EstandarAreaCargaHorariaJpaEntity> list = inv.getArgument(0);
            List<EstandarAreaCargaHorariaJpaEntity> saved = new ArrayList<>();
            for (EstandarAreaCargaHorariaJpaEntity a : list) {
                areasStore.put(a.getId(), a);
                saved.add(a);
            }
            return saved;
        });
        lenient().when(areaRepository.findByEstandarIdOrderByOrdenAsc(any())).thenAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            return areasStore.values().stream()
                    .filter(a -> a.getEstandar() != null && eid.equals(a.getEstandar().getId()))
                    .sorted(Comparator.comparingInt(EstandarAreaCargaHorariaJpaEntity::getOrden))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            UUID eid = inv.getArgument(0);
            areasStore.entrySet().removeIf(en -> en.getValue().getEstandar() != null && eid.equals(en.getValue().getEstandar().getId()));
            return null;
        }).when(areaRepository).deleteByEstandarId(any());
    }

    private CarreraJpaEntity buildCarrera(String nombre, String sigla) {
        UnidadAcademicaJpaEntity ua = new UnidadAcademicaJpaEntity();
        ua.setId(UUID.randomUUID());
        ua.setNombre("Escuela de Ingeniería");
        CarreraJpaEntity c = new CarreraJpaEntity();
        c.setId(UUID.randomUUID());
        c.setNombre(nombre);
        c.setSigla(sigla);
        c.setUnidadAcademica(ua);
        return c;
    }

    private User userAea() {
        Role role = Role.system(UUID.randomUUID(), "AEA", "AEA", "AEA");
        return User.rehydrate(UUID.randomUUID(), "user_aea", "aea@undec.edu.ar",
                "hash", true, false, null, Set.of(role));
    }

    private User userAdminSistema(UUID uaId) {
        Role role = Role.system(UUID.randomUUID(), "ADMIN_SISTEMA", "Admin Sistema", "Admin Sistema");
        return User.rehydrate(UUID.randomUUID(), "user_admin_sistema", "admin@undec.edu.ar",
                "hash", true, false, uaId, Set.of(role));
    }

    private User userAdminSistemaYDirectorEscuela(UUID uaId) {
        Role admin = Role.system(UUID.randomUUID(), "ADMIN_SISTEMA", "Admin Sistema", "Admin Sistema");
        Role director = Role.system(UUID.randomUUID(), "DIRECTOR_ESCUELA", "Director de Escuela", "Director de Escuela");
        return User.rehydrate(UUID.randomUUID(), "user_admin_dir", "admin.dir@undec.edu.ar",
                "hash", true, false, uaId, Set.of(admin, director));
    }
}
