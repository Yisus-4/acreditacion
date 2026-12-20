package com.undec.acreditacion.infrastructure.academica;

import com.undec.acreditacion.domain.entities.EstadoDictadoActividad;
import com.undec.acreditacion.domain.entities.EstadoVigenciaEstandar;
import com.undec.acreditacion.domain.entities.TipoEvaluacionEstandar22;
import com.undec.acreditacion.domain.entities.TipoSeccionCargaHoraria;
import com.undec.acreditacion.domain.entities.TipoSeccionEstandar22;
import com.undec.acreditacion.domain.exceptions.BusinessRuleConflictException;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.academica.dto.ActividadCurricularCatalogoDto;
import com.undec.acreditacion.infrastructure.academica.dto.GuardarActividadCatalogoRequest;
import com.undec.acreditacion.infrastructure.academica.service.ActividadCurricularCatalogoService;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularCatalogoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.AmbitoPracticaActividadMaestraJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.AmbitoPracticaJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoActividadCurricularJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.InmuebleJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularCatalogoRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularPlanRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAmbitoPracticaActividadMaestraRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEspacioFisicoActividadCurricularRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.TipoEspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.EliminarAsignaturaPlanService;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.SincronizacionBidireccionalPlanService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import com.undec.acreditacion.infrastructure.estandares.dto.EstandarDetalleDto;
import com.undec.acreditacion.infrastructure.estandares.dto.FichaEstandarActividadDto;
import com.undec.acreditacion.infrastructure.estandares.dto.GuardarFichaEstandarRequest;
import com.undec.acreditacion.infrastructure.estandares.persistence.ActividadCurricularCargaHorariaAreaJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.ActividadCurricularCargaHorariaResumenJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.ActividadCurricularEvaluacion22JpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarAreaCargaHorariaJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarEscalaEvaluacionJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarFormaEvaluacion22JpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarGrupo22JpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarItem22JpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataActividadCurricularCargaHorariaAreaRepository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataActividadCurricularCargaHorariaResumenRepository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataActividadCurricularEvaluacion22Repository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataEstandarAreaCargaHorariaRepository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataEstandarEscalaEvaluacionRepository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataEstandarGrupo22Repository;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataEstandarItem22Repository;
import com.undec.acreditacion.infrastructure.estandares.service.ActividadEstandarFichaService;
import com.undec.acreditacion.infrastructure.estandares.service.EstandarService;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ActividadCurricularCatalogoServiceTest {

    @Mock private SpringDataActividadCurricularCatalogoRepository catalogoRepository;
    @Mock private SpringDataActividadCurricularPlanRepository asignaturaRepository;
    @Mock private SpringDataPlanEstudioFt001Repository planRepository;
    @Mock private SpringDataAmbitoPracticaActividadMaestraRepository ambitoActividadRepository;
    @Mock private SpringDataEspacioFisicoActividadCurricularRepository espacioActividadRepository;
    @Mock private SincronizacionBidireccionalPlanService sincronizacionPlanService;
    @Mock private EliminarAsignaturaPlanService eliminarAsignaturaPlanService;

    @Mock private SpringDataEstandarEscalaEvaluacionRepository escalaRepository;
    @Mock private SpringDataEstandarGrupo22Repository grupoRepository;
    @Mock private SpringDataEstandarItem22Repository itemRepository;
    @Mock private SpringDataEstandarAreaCargaHorariaRepository areaRepository;
    @Mock private SpringDataActividadCurricularEvaluacion22Repository evaluacion22Repository;
    @Mock private SpringDataActividadCurricularCargaHorariaAreaRepository cargaAreaRepository;
    @Mock private SpringDataActividadCurricularCargaHorariaResumenRepository cargaResumenRepository;
    @Mock private EstandarService estandarService;

    private ActividadEstandarFichaService fichaService;
    private ActividadCurricularCatalogoService catalogoService;

    private Map<UUID, ActividadCurricularCatalogoJpaEntity> catalogosDb;
    private Map<UUID, ActividadCurricularPlanJpaEntity> asignaturasDb;
    private Map<UUID, PlanEstudioFt001JpaEntity> planesDb;
    private Map<UUID, List<ActividadCurricularEvaluacion22JpaEntity>> evalsDb;
    private Map<UUID, List<ActividadCurricularCargaHorariaAreaJpaEntity>> cargasDb;
    private Map<UUID, ActividadCurricularCargaHorariaResumenJpaEntity> resumenesDb;

    @BeforeEach
    void setUp() {
        catalogosDb = new LinkedHashMap<>();
        asignaturasDb = new LinkedHashMap<>();
        planesDb = new LinkedHashMap<>();
        evalsDb = new LinkedHashMap<>();
        cargasDb = new LinkedHashMap<>();
        resumenesDb = new LinkedHashMap<>();

        fichaService = new ActividadEstandarFichaService(
                planRepository,
                asignaturaRepository,
                escalaRepository,
                grupoRepository,
                itemRepository,
                areaRepository,
                evaluacion22Repository,
                cargaAreaRepository,
                cargaResumenRepository,
                estandarService
        );

        catalogoService = new ActividadCurricularCatalogoService(
                catalogoRepository,
                asignaturaRepository,
                planRepository,
                ambitoActividadRepository,
                espacioActividadRepository,
                fichaService,
                sincronizacionPlanService,
                eliminarAsignaturaPlanService
        );

        lenient().when(catalogoRepository.save(any())).thenAnswer(inv -> {
            ActividadCurricularCatalogoJpaEntity e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            catalogosDb.put(e.getId(), e);
            return e;
        });
        lenient().when(catalogoRepository.findById(any())).thenAnswer(inv ->
                Optional.ofNullable(catalogosDb.get(inv.getArgument(0))));
        lenient().when(catalogoRepository.findByActivoTrueOrderByDenominacionAsc()).thenAnswer(inv ->
                catalogosDb.values().stream()
                        .filter(c -> Boolean.TRUE.equals(c.getActivo()))
                        .sorted(Comparator.comparing(ActividadCurricularCatalogoJpaEntity::getDenominacion, String.CASE_INSENSITIVE_ORDER))
                        .toList());

        lenient().when(planRepository.findById(any())).thenAnswer(inv ->
                Optional.ofNullable(planesDb.get(inv.getArgument(0))));
        lenient().when(planRepository.save(any())).thenAnswer(inv -> {
            PlanEstudioFt001JpaEntity p = inv.getArgument(0);
            planesDb.put(p.getId(), p);
            return p;
        });

        lenient().when(asignaturaRepository.save(any())).thenAnswer(inv -> {
            ActividadCurricularPlanJpaEntity a = inv.getArgument(0);
            if (a.getId() == null) a.setId(UUID.randomUUID());
            asignaturasDb.put(a.getId(), a);
            return a;
        });
        lenient().when(asignaturaRepository.findById(any())).thenAnswer(inv ->
                Optional.ofNullable(asignaturasDb.get(inv.getArgument(0))));
        lenient().when(asignaturaRepository.findByPlanEstudioIdOrderByNumeroOrdenAsc(any())).thenAnswer(inv -> {
            UUID planId = inv.getArgument(0);
            return asignaturasDb.values().stream()
                    .filter(a -> a.getPlanEstudio() != null && planId.equals(a.getPlanEstudio().getId()))
                    .sorted(Comparator.comparing(a -> a.getNumeroOrden() != null ? a.getNumeroOrden() : Integer.MAX_VALUE))
                    .toList();
        });
        lenient().doAnswer(inv -> {
            ActividadCurricularPlanJpaEntity a = inv.getArgument(0);
            asignaturasDb.remove(a.getId());
            return null;
        }).when(asignaturaRepository).delete(any(ActividadCurricularPlanJpaEntity.class));
        lenient().when(asignaturaRepository.findByActividadCatalogoId(any())).thenAnswer(inv -> {
            UUID catId = inv.getArgument(0);
            return asignaturasDb.values().stream()
                    .filter(a -> a.getActividadCatalogo() != null && catId.equals(a.getActividadCatalogo().getId()))
                    .toList();
        });
        lenient().when(asignaturaRepository.findByActividadCatalogoIdIn(anyCollection())).thenAnswer(inv -> {
            Collection<UUID> ids = inv.getArgument(0);
            return asignaturasDb.values().stream()
                    .filter(a -> a.getActividadCatalogo() != null && ids.contains(a.getActividadCatalogo().getId()))
                    .toList();
        });
        lenient().when(asignaturaRepository.findByActividadCatalogoIdAndPlanEstudioId(any(), any())).thenAnswer(inv -> {
            UUID catId = inv.getArgument(0);
            UUID planId = inv.getArgument(1);
            return asignaturasDb.values().stream()
                    .filter(a -> a.getActividadCatalogo() != null && catId.equals(a.getActividadCatalogo().getId()))
                    .filter(a -> a.getPlanEstudio() != null && planId.equals(a.getPlanEstudio().getId()))
                    .findFirst();
        });
        lenient().when(asignaturaRepository.findMaxNumeroOrdenByPlanEstudioId(any())).thenAnswer(inv -> {
            UUID planId = inv.getArgument(0);
            return asignaturasDb.values().stream()
                    .filter(a -> a.getPlanEstudio() != null && planId.equals(a.getPlanEstudio().getId()))
                    .map(ActividadCurricularPlanJpaEntity::getNumeroOrden)
                    .filter(Objects::nonNull)
                    .max(Integer::compareTo)
                    .orElse(0);
        });

        lenient().doAnswer(inv -> {
            UUID asigId = inv.getArgument(0);
            evalsDb.remove(asigId);
            return null;
        }).when(evaluacion22Repository).deleteByActividadCurricularId(any());
        lenient().when(evaluacion22Repository.saveAll(any())).thenAnswer(inv -> {
            Iterable<ActividadCurricularEvaluacion22JpaEntity> items = inv.getArgument(0);
            List<ActividadCurricularEvaluacion22JpaEntity> saved = new ArrayList<>();
            for (ActividadCurricularEvaluacion22JpaEntity e : items) {
                evalsDb.computeIfAbsent(e.getActividadCurricular().getId(), k -> new ArrayList<>()).add(e);
                saved.add(e);
            }
            return saved;
        });
        lenient().when(evaluacion22Repository.findByActividadCurricularId(any())).thenAnswer(inv ->
                evalsDb.getOrDefault(inv.getArgument(0), List.of()));

        lenient().doAnswer(inv -> {
            UUID asigId = inv.getArgument(0);
            cargasDb.remove(asigId);
            return null;
        }).when(cargaAreaRepository).deleteByActividadCurricularId(any());
        lenient().when(cargaAreaRepository.saveAll(any())).thenAnswer(inv -> {
            Iterable<ActividadCurricularCargaHorariaAreaJpaEntity> items = inv.getArgument(0);
            List<ActividadCurricularCargaHorariaAreaJpaEntity> saved = new ArrayList<>();
            for (ActividadCurricularCargaHorariaAreaJpaEntity c : items) {
                cargasDb.computeIfAbsent(c.getActividadCurricular().getId(), k -> new ArrayList<>()).add(c);
                saved.add(c);
            }
            return saved;
        });
        lenient().when(cargaAreaRepository.findByActividadCurricularId(any())).thenAnswer(inv ->
                cargasDb.getOrDefault(inv.getArgument(0), List.of()));

        lenient().when(cargaResumenRepository.save(any())).thenAnswer(inv -> {
            ActividadCurricularCargaHorariaResumenJpaEntity r = inv.getArgument(0);
            resumenesDb.put(r.getActividadCurricularId(), r);
            return r;
        });
        lenient().when(cargaResumenRepository.findById(any())).thenAnswer(inv ->
                Optional.ofNullable(resumenesDb.get(inv.getArgument(0))));

        lenient().when(ambitoActividadRepository.findByActividadCurricularIdIn(anyCollection())).thenReturn(List.of());
        lenient().when(espacioActividadRepository.findByActividadCurricularIdIn(anyCollection())).thenReturn(List.of());
    }

    @Test
    @DisplayName("Review Focus #4: actividad compartida en 2 planes mantiene cargas horarias independientes al actualizar catálogo")
    void debeCrearActividadCompartidaEnDosPlanesConCargasHorariasIndependientes() {
        EstandarFixture ef = buildEstandarConDosFormas();
        PlanEstudioFt001JpaEntity planA = crearPlan("Plan A 2024", "Ingeniería Civil", "IC", ef.estandar);
        PlanEstudioFt001JpaEntity planB = crearPlan("Plan B 2025", "Ingeniería Electrónica", "IE", ef.estandar);
        stubEstandar(ef);

        ActividadCurricularCatalogoDto creada = catalogoService.crear(new GuardarActividadCatalogoRequest(
                "MAT-101",
                "Álgebra I",
                "Programa analítico base de Álgebra I",
                true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", 1, "C.B.", "1º", 100, 90, 10, 6, null, "ACTIVA"),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), "OPTATIVA", 3, "C.B.", "2º", 90, 60, 30, 5, null, "ACTIVA")
                )
        ));

        assertEquals("Álgebra I", creada.denominacion());
        assertEquals(2, creada.planesAsociados().size());
        ActividadCurricularCatalogoDto.PlanAsociadoDto vinculoA = findPlanDto(creada, planA.getId());
        ActividadCurricularCatalogoDto.PlanAsociadoDto vinculoB = findPlanDto(creada, planB.getId());
        assertEquals("OBLIGATORIA", vinculoA.situacionCurricular());
        assertTrue(vinculoA.esObligatoria());
        assertEquals("OPTATIVA", vinculoB.situacionCurricular());
        assertFalse(vinculoB.esObligatoria());

        // Guardar carga 2.3/2.4 distinta en Plan A (presencial 90 / distancia 10)
        catalogoService.guardarFichaPorPlan(creada.id(), planA.getId(), new GuardarFichaEstandarRequest(
                List.of(
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaA.getId(), ef.escalaAAlto.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaB.getId(), ef.escalaBEjecuta.getId())
                ),
                List.of(
                        new FichaEstandarActividadDto.CargaAreaDto(ef.area311.getId(), 90, 10, 0, 0),
                        new FichaEstandarActividadDto.CargaAreaDto(ef.area312.getId(), 0, 0, 30, 0)
                ),
                new FichaEstandarActividadDto.ResumenCargaDto("Aula 1", 5, 1, 2, 0)
        ));

        // Guardar carga 2.3/2.4 distinta en Plan B (presencial 60 / distancia 30)
        catalogoService.guardarFichaPorPlan(creada.id(), planB.getId(), new GuardarFichaEstandarRequest(
                List.of(
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaA.getId(), ef.escalaANinguno.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaB.getId(), ef.escalaBObserva.getId())
                ),
                List.of(
                        new FichaEstandarActividadDto.CargaAreaDto(ef.area311.getId(), 60, 30, 0, 0),
                        new FichaEstandarActividadDto.CargaAreaDto(ef.area312.getId(), 0, 0, 15, 5)
                ),
                new FichaEstandarActividadDto.ResumenCargaDto("Lab virtual", 4, 2, 1, 1)
        ));

        // Actualizar denominación y código en catálogo (sin pisar cargas ni horas individuales)
        ActividadCurricularCatalogoDto actualizada = catalogoService.actualizar(creada.id(), new GuardarActividadCatalogoRequest(
                "MAT-101-R",
                "Álgebra y Geometría Analítica",
                "Programa analítico actualizado",
                true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), null, null, null, null, null, null, null, null, null, null),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), null, null, null, null, null, null, null, null, null, null)
                )
        ));

        assertEquals("Álgebra y Geometría Analítica", actualizada.denominacion());
        assertEquals("MAT-101-R", actualizada.codigo());

        ActividadCurricularCatalogoDto.PlanAsociadoDto detA = findPlanDto(actualizada, planA.getId());
        ActividadCurricularCatalogoDto.PlanAsociadoDto detB = findPlanDto(actualizada, planB.getId());

        assertEquals("Álgebra y Geometría Analítica", asignaturasDb.get(detA.actividadPlanId()).getNombre());
        assertEquals("MAT-101-R", asignaturasDb.get(detA.actividadPlanId()).getCodigo());
        assertEquals("Álgebra y Geometría Analítica", asignaturasDb.get(detB.actividadPlanId()).getNombre());
        assertEquals("MAT-101-R", asignaturasDb.get(detB.actividadPlanId()).getCodigo());

        assertEquals("OBLIGATORIA", detA.situacionCurricular());
        assertEquals("OPTATIVA", detB.situacionCurricular());
        assertEquals(100, detA.horasReloj());
        assertEquals(90, detB.horasReloj());

        FichaEstandarActividadDto.CargaAreaDto cargaA311 = detA.fichaEstandar().cargasPorArea().stream()
                .filter(c -> c.areaCargaHorariaId().equals(ef.area311.getId())).findFirst().orElseThrow();
        FichaEstandarActividadDto.CargaAreaDto cargaB311 = detB.fichaEstandar().cargasPorArea().stream()
                .filter(c -> c.areaCargaHorariaId().equals(ef.area311.getId())).findFirst().orElseThrow();

        assertEquals(90, cargaA311.horasTotalPresencial());
        assertEquals(10, cargaA311.horasTotalDistancia());
        assertEquals(60, cargaB311.horasTotalPresencial());
        assertEquals(30, cargaB311.horasTotalDistancia());
        assertEquals(2, detA.fichaEstandar().respuestas22().size());
        assertEquals(2, detB.fichaEstandar().respuestas22().size());

        // Totales del plan maestro recalculados en crear
        assertEquals(90, planA.getHorasPresenciales());
        assertEquals(10, planA.getHorasNoPresenciales());
        assertEquals(100, planA.getHorasTotales());
        assertEquals(60, planB.getHorasPresenciales());
        assertEquals(30, planB.getHorasNoPresenciales());
        assertEquals(90, planB.getHorasTotales());

        verify(sincronizacionPlanService, atLeast(2)).propagarActualizacionAsignatura(any(), any());
    }

    @Test
    @DisplayName("Review Focus #5: laboratoriosQueUsa deriva solo ámbitos activos deduplicados y espacios tipo laboratorio activos")
    void debeTraerLaboratoriosQueUsaDesdeFichasDeAmbitosDePractica() {
        PlanEstudioFt001JpaEntity planA = crearPlan("Plan A", "Agronomía", "AG", null);
        PlanEstudioFt001JpaEntity planB = crearPlan("Plan B", "Enología", "EN", null);

        ActividadCurricularCatalogoDto creada = catalogoService.crear(new GuardarActividadCatalogoRequest(
                "QUI-201",
                "Química Orgánica",
                null,
                true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", 1, "CB", "2º", 80, 80, 0, 5, null, "ACTIVA"),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), "OBLIGATORIA", 2, "CB", "2º", 80, 80, 0, 5, null, "ACTIVA")
                )
        ));

        UUID asigAId = findPlanDto(creada, planA.getId()).actividadPlanId();
        UUID asigBId = findPlanDto(creada, planB.getId()).actividadPlanId();

        InmuebleJpaEntity inmueble = new InmuebleJpaEntity();
        inmueble.setId(UUID.randomUUID());
        inmueble.setNombre("Campus Los Sarmientos");

        AmbitoPracticaJpaEntity labActivo = crearAmbito("Laboratorio de Química", "INTERNO", true, inmueble);
        AmbitoPracticaJpaEntity labInactivo = crearAmbito("Laboratorio Viejo Clausurado", "INTERNO", false, inmueble);
        AmbitoPracticaJpaEntity campoActivo = crearAmbito("Campo Experimental", "UNIDAD_DEMOSTRATIVA", true, null);

        when(ambitoActividadRepository.findByActividadCurricularIdIn(anyCollection()))
                .thenReturn(List.of(
                        new AmbitoPracticaActividadMaestraJpaEntity(UUID.randomUUID(), labActivo, asignaturasDb.get(asigAId), null),
                        new AmbitoPracticaActividadMaestraJpaEntity(UUID.randomUUID(), labInactivo, asignaturasDb.get(asigAId), null),
                        new AmbitoPracticaActividadMaestraJpaEntity(UUID.randomUUID(), labActivo, asignaturasDb.get(asigBId), null),
                        new AmbitoPracticaActividadMaestraJpaEntity(UUID.randomUUID(), campoActivo, asignaturasDb.get(asigBId), null)
                ));

        EspacioFisicoJpaEntity espLab = crearEspacio("Lab de Instrumental", "LABORATORIO", "Laboratorio", true, inmueble);
        EspacioFisicoJpaEntity espLabInactivo = crearEspacio("Lab En Desuso", "LABORATORIO", "Laboratorio", false, inmueble);
        EspacioFisicoJpaEntity espAula = crearEspacio("Aula 102", "AULA", "Aula común", true, inmueble);

        when(espacioActividadRepository.findByActividadCurricularIdIn(anyCollection()))
                .thenReturn(List.of(
                        new EspacioFisicoActividadCurricularJpaEntity(UUID.randomUUID(), espLab, planA.getCarrera().getId(), planA, asignaturasDb.get(asigAId), 1, null),
                        new EspacioFisicoActividadCurricularJpaEntity(UUID.randomUUID(), espLabInactivo, planA.getCarrera().getId(), planA, asignaturasDb.get(asigAId), 1, null),
                        new EspacioFisicoActividadCurricularJpaEntity(UUID.randomUUID(), espAula, planA.getCarrera().getId(), planA, asignaturasDb.get(asigAId), 1, null)
                ));

        ActividadCurricularCatalogoDto detalle = catalogoService.obtenerDetalle(creada.id());
        assertEquals(3, detalle.laboratoriosQueUsa().size());

        List<UUID> ambitoIds = detalle.laboratoriosQueUsa().stream()
                .map(ActividadCurricularCatalogoDto.LaboratorioUsadoDto::ambitoId)
                .toList();
        assertTrue(ambitoIds.contains(labActivo.getId()));
        assertTrue(ambitoIds.contains(campoActivo.getId()));
        assertTrue(ambitoIds.contains(espLab.getId()));
        assertFalse(ambitoIds.contains(labInactivo.getId()));
        assertFalse(ambitoIds.contains(espLabInactivo.getId()));
        assertFalse(ambitoIds.contains(espAula.getId()));

        ActividadCurricularCatalogoDto.LaboratorioUsadoDto labDto = detalle.laboratoriosQueUsa().stream()
                .filter(l -> l.ambitoId().equals(labActivo.getId())).findFirst().orElseThrow();
        assertEquals("AMBITO_PRACTICA", labDto.origen());
        assertEquals("Campus Los Sarmientos", labDto.inmuebleNombre());

        ActividadCurricularCatalogoDto.LaboratorioUsadoDto espDto = detalle.laboratoriosQueUsa().stream()
                .filter(l -> l.ambitoId().equals(espLab.getId())).findFirst().orElseThrow();
        assertEquals("ESPACIO_FISICO", espDto.origen());
    }

    @Test
    @DisplayName("Review Focus #3: rechaza respuesta 2.2 con escala perteneciente a otra forma de evaluación")
    void debeRechazarRespuesta22ConEscalaDeOtraFormaDeEvaluacion() {
        EstandarFixture ef = buildEstandarConDosFormas();
        PlanEstudioFt001JpaEntity plan = crearPlan("Plan Sistemas 2026", "Ingeniería en Sistemas", "ISI", ef.estandar);
        stubEstandar(ef);

        ActividadCurricularPlanJpaEntity asig = new ActividadCurricularPlanJpaEntity();
        asig.setId(UUID.randomUUID());
        asig.setPlanEstudio(plan);
        asig.setNumeroOrden(1);
        asig.setCodigo("SIS-301");
        asig.setNombre("Diseño de Sistemas");
        asig.setHorasReloj(100);
        asignaturasDb.put(asig.getId(), asig);

        // Ítem de Forma A (Ninguno..Alto) intentando guardarse con escala de Forma B (Observa..Ejecuta)
        GuardarFichaEstandarRequest reqInvalida = new GuardarFichaEstandarRequest(
                List.of(
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaA.getId(), ef.escalaBEjecuta.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaB.getId(), ef.escalaBObserva.getId())
                ),
                List.of(new FichaEstandarActividadDto.CargaAreaDto(ef.area311.getId(), 100, 0, 0, 0)),
                new FichaEstandarActividadDto.ResumenCargaDto("Aula", 6, 0, 0, 0)
        );

        DomainValidationException ex = assertThrows(DomainValidationException.class,
                () -> fichaService.guardarFicha(plan.getId(), asig.getId(), reqInvalida));
        assertTrue(ex.getMessage().toLowerCase(Locale.ROOT).contains("forma de evaluación"));

        // Con escalas correctas por forma -> OK
        GuardarFichaEstandarRequest reqValida = new GuardarFichaEstandarRequest(
                List.of(
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaA.getId(), ef.escalaAAlto.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaB.getId(), ef.escalaBEjecuta.getId())
                ),
                List.of(new FichaEstandarActividadDto.CargaAreaDto(ef.area311.getId(), 100, 0, 0, 0)),
                new FichaEstandarActividadDto.ResumenCargaDto("Aula", 6, 0, 0, 0)
        );
        FichaEstandarActividadDto ok = fichaService.guardarFicha(plan.getId(), asig.getId(), reqValida);
        assertTrue(ok.seccion22Completa());

        // Compatibilidad legacy: ítem sin formaEvaluacion acepta escala global sin forma
        EstandarItem22JpaEntity itemLegacy = new EstandarItem22JpaEntity();
        itemLegacy.setId(UUID.randomUUID());
        itemLegacy.setGrupo(ef.grupo);
        itemLegacy.setOrden(3);
        itemLegacy.setEnunciado("Ítem legacy");
        itemLegacy.setFormaEvaluacion(null);

        EstandarEscalaEvaluacionJpaEntity escalaLegacy = new EstandarEscalaEvaluacionJpaEntity();
        escalaLegacy.setId(UUID.randomUUID());
        escalaLegacy.setEstandar(ef.estandar);
        escalaLegacy.setOrden(5);
        escalaLegacy.setCodigo("LEGACY");
        escalaLegacy.setEtiqueta("Legacy");
        escalaLegacy.setFormaEvaluacion(null);

        when(itemRepository.findByGrupoIdInOrderByOrdenAsc(anyCollection()))
                .thenReturn(List.of(ef.itemFormaA, ef.itemFormaB, itemLegacy));
        when(itemRepository.findByGrupoEstandarIdOrderByOrdenAsc(ef.estandar.getId()))
                .thenReturn(List.of(ef.itemFormaA, ef.itemFormaB, itemLegacy));
        when(escalaRepository.findByEstandarIdOrderByOrdenAsc(ef.estandar.getId()))
                .thenReturn(List.of(ef.escalaANinguno, ef.escalaAAlto, ef.escalaBObserva, ef.escalaBEjecuta, escalaLegacy));

        GuardarFichaEstandarRequest reqLegacyOk = new GuardarFichaEstandarRequest(
                List.of(
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaA.getId(), ef.escalaAAlto.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(ef.itemFormaB.getId(), ef.escalaBEjecuta.getId()),
                        new FichaEstandarActividadDto.Respuesta22Dto(itemLegacy.getId(), escalaLegacy.getId())
                ),
                List.of(new FichaEstandarActividadDto.CargaAreaDto(ef.area311.getId(), 100, 0, 0, 0)),
                new FichaEstandarActividadDto.ResumenCargaDto("Aula", 6, 0, 0, 0)
        );
        assertDoesNotThrow(() -> fichaService.guardarFicha(plan.getId(), asig.getId(), reqLegacyOk));
    }

    @Test
    @DisplayName("Sincroniza altas/bajas de planes maestros y valida situacionCurricular y esMaestro")
    void debeSincronizarAltasYBajasDePlanesYValidarSituacionCurricular() {
        PlanEstudioFt001JpaEntity planA = crearPlan("Plan A", "Sistemas", "ISI", null);
        PlanEstudioFt001JpaEntity planB = crearPlan("Plan B", "Mecatrónica", "IM", null);
        PlanEstudioFt001JpaEntity planC = crearPlan("Plan C", "Industrial", "II", null);
        PlanEstudioFt001JpaEntity planClon = crearPlan("Plan Clon", "Sistemas", "ISI", null);
        planClon.setEsMaestro(false);

        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "X-1", "Actividad inválida", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        planA.getId(), "INEXISTENTE", null, null, null, null, null, null, null, null, null))
        )));
        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "X-2", "Actividad en clon", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        planClon.getId(), "OBLIGATORIA", null, null, null, null, null, null, null, null, null))
        )));

        ActividadCurricularCatalogoDto creada = catalogoService.crear(new GuardarActividadCatalogoRequest(
                "PRY-500", "Práctica Profesional", null, true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", 1, null, null, 120, 120, 0, 8, null, "ACTIVA"),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), "ELECTIVA", 2, null, null, 80, 80, 0, 5, null, "ACTIVA")
                )
        ));

        UUID planBAsigId = findPlanDto(creada, planB.getId()).actividadPlanId();
        assertFalse(findPlanDto(creada, planB.getId()).esObligatoria());

        ActividadCurricularCatalogoDto actualizada = catalogoService.actualizar(creada.id(), new GuardarActividadCatalogoRequest(
                "PRY-500", "Práctica Profesional Supervisada", null, true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "PROYECTO_INTEGRADOR", null, null, null, null, null, null, null, null, null),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planC.getId(), "PPS", 5, null, null, 200, 200, 0, 10, null, "ACTIVA")
                )
        ));

        assertEquals(2, actualizada.planesAsociados().size());
        assertTrue(findPlanDto(actualizada, planA.getId()).esObligatoria());
        assertEquals("PROYECTO_INTEGRADOR", findPlanDto(actualizada, planA.getId()).situacionCurricular());
        assertTrue(findPlanDto(actualizada, planC.getId()).esObligatoria());
        assertEquals("PPS", findPlanDto(actualizada, planC.getId()).situacionCurricular());
        verify(eliminarAsignaturaPlanService).eliminarAsignatura(planB.getId(), planBAsigId);
    }

    @Test
    @DisplayName("Filtra listado por carrera, plan y texto y tolera planes sin estándar asignado")
    void debeFiltrarListadoYTolerarPlanSinEstandar() {
        PlanEstudioFt001JpaEntity planA = crearPlan("Plan Civil", "Ingeniería Civil", "IC", null);
        PlanEstudioFt001JpaEntity planB = crearPlan("Plan Agronomía", "Ingeniería Agronómica", "IA", null);

        catalogoService.crear(new GuardarActividadCatalogoRequest(
                "FIS-101", "Física I", "Mecánica clásica", true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        planA.getId(), "OBLIGATORIA", 1, null, null, 90, 90, 0, 6, null, "ACTIVA"))
        ));
        catalogoService.crear(new GuardarActividadCatalogoRequest(
                "BOT-101", "Botánica General", "Morfología vegetal", true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        planB.getId(), "OBLIGATORIA", 1, null, null, 80, 80, 0, 5, null, "ACTIVA"))
        ));

        assertEquals(2, catalogoService.listar(null, null, null).size());
        assertEquals(1, catalogoService.listar(planA.getCarrera().getId(), null, null).size());
        assertEquals(1, catalogoService.listar(null, planB.getId(), null).size());
        assertEquals(1, catalogoService.listar(null, null, "morfología").size());

        ActividadCurricularCatalogoDto det = catalogoService.obtenerDetalle(
                catalogoService.listar(null, planA.getId(), null).get(0).id());
        assertNull(det.planesAsociados().get(0).fichaEstandar());
    }

    @Test
    @DisplayName("Round 1: listar usa consultas batch O(1), actualiza horas totales del plan, sincroniza esObligatoria y delega guards al desvincular")
    void debeAplicarFixesDeRevisionRound1() {
        // Fix #3: entidad legacy setEsObligatoria(false) -> OPTATIVA; PPS se preserva
        ActividadCurricularPlanJpaEntity legacyOptativa = new ActividadCurricularPlanJpaEntity();
        legacyOptativa.setEsObligatoria(false);
        assertEquals("OPTATIVA", legacyOptativa.getSituacionCurricular());
        legacyOptativa.setEsObligatoria(true);
        assertEquals("OBLIGATORIA", legacyOptativa.getSituacionCurricular());
        legacyOptativa.setSituacionCurricular("PPS");
        legacyOptativa.setEsObligatoria(true);
        assertEquals("PPS", legacyOptativa.getSituacionCurricular());

        // Fix #1: DataIntegrityViolationException -> 409 Conflict
        AcademicaExceptionHandler handler = new AcademicaExceptionHandler();
        ResponseEntity<Map<String, Object>> conflictResp =
                handler.handleDataIntegrityViolation(new DataIntegrityViolationException("fk violation"));
        assertEquals(HttpStatus.CONFLICT, conflictResp.getStatusCode());
        assertTrue(String.valueOf(conflictResp.getBody().get("message")).toLowerCase(Locale.ROOT).contains("desvincular"));

        // Fix #2 & #4: recalcular horas del plan en crear/actualizar/inactivar y batch O(1) en listar
        PlanEstudioFt001JpaEntity planA = crearPlan("Plan A", "Civil", "IC", null);
        PlanEstudioFt001JpaEntity planB = crearPlan("Plan B", "Sistemas", "ISI", null);

        ActividadCurricularCatalogoDto act1 = catalogoService.crear(new GuardarActividadCatalogoRequest(
                "A-1", "Materia 1", null, true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", 1, null, null, 80, 60, 20, 5, null, "ACTIVA"),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), "OBLIGATORIA", 1, null, null, 40, 40, 0, 3, null, "ACTIVA")
                )
        ));
        catalogoService.crear(new GuardarActividadCatalogoRequest(
                "A-2", "Materia 2", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        planA.getId(), "OPTATIVA", 2, null, null, 60, 50, 10, 4, null, "ACTIVA"))
        ));
        assertEquals(110, planA.getHorasPresenciales());
        assertEquals(30, planA.getHorasNoPresenciales());
        assertEquals(140, planA.getHorasTotales());

        // Cambiar estadoDictado a INACTIVA y horas -> recalcula Plan A
        catalogoService.actualizar(act1.id(), new GuardarActividadCatalogoRequest(
                "A-1", "Materia 1", null, true,
                List.of(
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", 1, null, null, 80, 60, 20, 5, null, "INACTIVA"),
                        new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planB.getId(), "OBLIGATORIA", 1, null, null, 90, 70, 20, 6, null, "ACTIVA")
                )
        ));
        assertEquals(50, planA.getHorasPresenciales());
        assertEquals(10, planA.getHorasNoPresenciales());
        assertEquals(60, planA.getHorasTotales());
        assertEquals(70, planB.getHorasPresenciales());
        assertEquals(20, planB.getHorasNoPresenciales());
        assertEquals(90, planB.getHorasTotales());

        // Fix #4: listar con 2 actividades ejecuta 1 sola consulta batch de ámbitos y 1 de espacios
        clearInvocations(ambitoActividadRepository, espacioActividadRepository);
        List<ActividadCurricularCatalogoDto> lista = catalogoService.listar(null, null, null);
        assertEquals(2, lista.size());
        verify(ambitoActividadRepository, times(1)).findByActividadCurricularIdIn(anyCollection());
        verify(espacioActividadRepository, times(1)).findByActividadCurricularIdIn(anyCollection());
        verify(ambitoActividadRepository, never()).findAmbitosActivosByActividadCurricularId(any());
        verify(espacioActividadRepository, never()).findByActividadCurricularId(any());

        // Fix #1: si EliminarAsignaturaPlanService rechaza por correlativa/ámbito, se propaga el 409
        UUID planBAsigId = findPlanDto(act1, planB.getId()).actividadPlanId();
        doThrow(new BusinessRuleConflictException("Es correlativa de Otra"))
                .when(eliminarAsignaturaPlanService).eliminarAsignatura(planB.getId(), planBAsigId);
        assertThrows(BusinessRuleConflictException.class, () -> catalogoService.actualizar(act1.id(),
                new GuardarActividadCatalogoRequest(
                        "A-1", "Materia 1", null, true,
                        List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                                planA.getId(), "OBLIGATORIA", null, null, null, null, null, null, null, null, null))
                )));
    }

    @Test
    @DisplayName("Final Fix #3: valida longitud de codigo/denominacion, horas no negativas y distingue FK vs conflicto genérico 409")
    void debeValidarBoundsYDistinguirErrorFkDeConflictoGenerico() {
        PlanEstudioFt001JpaEntity plan = crearPlan("Plan A", "Sistemas", "ISI", null);

        String codigo51 = "C".repeat(51);
        String denom256 = "D".repeat(256);

        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                codigo51, "Materia válida", null, true, List.of())));
        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "COD-1", denom256, null, true, List.of())));

        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "COD-1", "Materia horas reloj neg", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        plan.getId(), "OBLIGATORIA", 1, null, null, -1, 0, 0, 0, null, "ACTIVA")))));
        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "COD-1", "Materia horas pres neg", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        plan.getId(), "OBLIGATORIA", 1, null, null, 10, -2, 0, 0, null, "ACTIVA")))));
        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "COD-1", "Materia horas no pres neg", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        plan.getId(), "OBLIGATORIA", 1, null, null, 10, 0, -3, 0, null, "ACTIVA")))));
        assertThrows(DomainValidationException.class, () -> catalogoService.crear(new GuardarActividadCatalogoRequest(
                "COD-1", "Materia horas sem neg", null, true,
                List.of(new GuardarActividadCatalogoRequest.PlanVinculoRequest(
                        plan.getId(), "OBLIGATORIA", 1, null, null, 10, 0, 0, -4, null, "ACTIVA")))));

        ActividadCurricularCatalogoDto creada = catalogoService.crear(new GuardarActividadCatalogoRequest(
                "C".repeat(50), "D".repeat(255), null, true, List.of()));
        assertEquals(50, creada.codigo().length());
        assertEquals(255, creada.denominacion().length());

        assertThrows(DomainValidationException.class, () -> catalogoService.actualizar(creada.id(),
                new GuardarActividadCatalogoRequest(codigo51, "Materia válida", null, true, null)));
        assertThrows(DomainValidationException.class, () -> catalogoService.actualizar(creada.id(),
                new GuardarActividadCatalogoRequest("COD-1", denom256, null, true, null)));

        AcademicaExceptionHandler handler = new AcademicaExceptionHandler();
        ResponseEntity<Map<String, Object>> fkResp = handler.handleDataIntegrityViolation(
                new DataIntegrityViolationException("error", new RuntimeException("violates foreign key constraint on solicitud_asignacion_curricular")));
        assertEquals(HttpStatus.CONFLICT, fkResp.getStatusCode());
        assertTrue(String.valueOf(fkResp.getBody().get("message")).contains("desvincular"));

        ResponseEntity<Map<String, Object>> genericResp = handler.handleDataIntegrityViolation(
                new DataIntegrityViolationException("error", new RuntimeException("value too long for type character varying(50)")));
        assertEquals(HttpStatus.CONFLICT, genericResp.getStatusCode());
        assertEquals("Conflicto de integridad de datos al guardar la actividad curricular.", genericResp.getBody().get("message"));
        assertFalse(String.valueOf(genericResp.getBody().get("message")).toLowerCase(Locale.ROOT).contains("designaciones docentes"));
    }

    private static class EstandarFixture {
        EstandarJpaEntity estandar;
        EstandarFormaEvaluacion22JpaEntity formaA;
        EstandarFormaEvaluacion22JpaEntity formaB;
        EstandarEscalaEvaluacionJpaEntity escalaANinguno;
        EstandarEscalaEvaluacionJpaEntity escalaAAlto;
        EstandarEscalaEvaluacionJpaEntity escalaBObserva;
        EstandarEscalaEvaluacionJpaEntity escalaBEjecuta;
        EstandarGrupo22JpaEntity grupo;
        EstandarItem22JpaEntity itemFormaA;
        EstandarItem22JpaEntity itemFormaB;
        EstandarAreaCargaHorariaJpaEntity area311;
        EstandarAreaCargaHorariaJpaEntity area312;
        EstandarDetalleDto detalleDto;
    }

    private EstandarFixture buildEstandarConDosFormas() {
        EstandarFixture f = new EstandarFixture();
        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(UUID.randomUUID());
        carrera.setNombre("Ingeniería");
        carrera.setSigla("ING");

        f.estandar = new EstandarJpaEntity();
        f.estandar.setId(UUID.randomUUID());
        f.estandar.setCarrera(carrera);
        f.estandar.setNombre("Estándar Multi-Forma");
        f.estandar.setEstadoVigencia(EstadoVigenciaEstandar.VIGENTE);
        f.estandar.setTipoSeccion22(TipoSeccionEstandar22.COMPETENCIAS);
        f.estandar.setTipoEvaluacion22(TipoEvaluacionEstandar22.ESCALA_UNICA);
        f.estandar.setDesarrollaCompetencias22(true);

        f.formaA = new EstandarFormaEvaluacion22JpaEntity();
        f.formaA.setId(UUID.randomUUID());
        f.formaA.setEstandar(f.estandar);
        f.formaA.setOrden(1);
        f.formaA.setCodigo("FORMA_A");
        f.formaA.setNombre("Nivel de aporte");

        f.formaB = new EstandarFormaEvaluacion22JpaEntity();
        f.formaB.setId(UUID.randomUUID());
        f.formaB.setEstandar(f.estandar);
        f.formaB.setOrden(2);
        f.formaB.setCodigo("FORMA_B");
        f.formaB.setNombre("Nivel de desempeño");

        f.escalaANinguno = escala(f.estandar, f.formaA, 1, "NINGUNO", "Ninguno");
        f.escalaAAlto = escala(f.estandar, f.formaA, 2, "ALTO", "Alto");
        f.escalaBObserva = escala(f.estandar, f.formaB, 1, "OBSERVA", "Observa");
        f.escalaBEjecuta = escala(f.estandar, f.formaB, 2, "EJECUTA", "Ejecuta");

        f.grupo = new EstandarGrupo22JpaEntity();
        f.grupo.setId(UUID.randomUUID());
        f.grupo.setEstandar(f.estandar);
        f.grupo.setOrden(1);
        f.grupo.setCodigo("G1");
        f.grupo.setTitulo("Competencias Tecnológicas");
        f.grupo.setHabilitado(true);

        f.itemFormaA = new EstandarItem22JpaEntity();
        f.itemFormaA.setId(UUID.randomUUID());
        f.itemFormaA.setGrupo(f.grupo);
        f.itemFormaA.setFormaEvaluacion(f.formaA);
        f.itemFormaA.setOrden(1);
        f.itemFormaA.setEnunciado("Identificar problemas");

        f.itemFormaB = new EstandarItem22JpaEntity();
        f.itemFormaB.setId(UUID.randomUUID());
        f.itemFormaB.setGrupo(f.grupo);
        f.itemFormaB.setFormaEvaluacion(f.formaB);
        f.itemFormaB.setOrden(2);
        f.itemFormaB.setEnunciado("Ejecutar ensayos");

        f.area311 = new EstandarAreaCargaHorariaJpaEntity();
        f.area311.setId(UUID.randomUUID());
        f.area311.setEstandar(f.estandar);
        f.area311.setTipoSeccion(TipoSeccionCargaHoraria.CARGA_TOTAL_311);
        f.area311.setOrden(1);
        f.area311.setCodigo("CIENCIAS_BASICAS");
        f.area311.setNombre("Ciencias Básicas");
        f.area311.setHabilitada(true);

        f.area312 = new EstandarAreaCargaHorariaJpaEntity();
        f.area312.setId(UUID.randomUUID());
        f.area312.setEstandar(f.estandar);
        f.area312.setTipoSeccion(TipoSeccionCargaHoraria.PRACTICA_312);
        f.area312.setOrden(1);
        f.area312.setCodigo("PRACTICA_LAB");
        f.area312.setNombre("Práctica de laboratorio");
        f.area312.setEtiquetaPractica("Práctica de laboratorio");
        f.area312.setHabilitada(true);

        f.detalleDto = new EstandarDetalleDto(
                f.estandar.getId(), carrera.getId(), carrera.getNombre(), carrera.getSigla(),
                f.estandar.getNombre(), "RM 1/26", null, 2026, EstadoVigenciaEstandar.VIGENTE,
                TipoSeccionEstandar22.COMPETENCIAS, TipoEvaluacionEstandar22.ESCALA_UNICA,
                null, null, 5, false, true, true, false,
                true, null, null, true, null, null, 2L, true,
                List.of(),
                List.of(
                        new EstandarDetalleDto.FormaEvaluacion22Dto(f.formaA.getId(), 1, "FORMA_A", "Nivel de aporte", null,
                                List.of(toEscalaDto(f.escalaANinguno), toEscalaDto(f.escalaAAlto))),
                        new EstandarDetalleDto.FormaEvaluacion22Dto(f.formaB.getId(), 2, "FORMA_B", "Nivel de desempeño", null,
                                List.of(toEscalaDto(f.escalaBObserva), toEscalaDto(f.escalaBEjecuta)))
                ),
                List.of(toEscalaDto(f.escalaANinguno), toEscalaDto(f.escalaAAlto), toEscalaDto(f.escalaBObserva), toEscalaDto(f.escalaBEjecuta)),
                List.of(new EstandarDetalleDto.Grupo22Dto(
                        f.grupo.getId(), 1, "G1", "Competencias Tecnológicas", null, true,
                        List.of(
                                new EstandarDetalleDto.Item22Dto(f.itemFormaA.getId(), 1, f.itemFormaA.getEnunciado(), f.formaA.getId(), "FORMA_A"),
                                new EstandarDetalleDto.Item22Dto(f.itemFormaB.getId(), 2, f.itemFormaB.getEnunciado(), f.formaB.getId(), "FORMA_B")
                        )
                )),
                List.of(),
                List.of(
                        new EstandarDetalleDto.AreaCargaHorariaDto(f.area311.getId(), TipoSeccionCargaHoraria.CARGA_TOTAL_311, 1, "CIENCIAS_BASICAS", "Ciencias Básicas", null, true, null, null, null),
                        new EstandarDetalleDto.AreaCargaHorariaDto(f.area312.getId(), TipoSeccionCargaHoraria.PRACTICA_312, 1, "PRACTICA_LAB", "Práctica de laboratorio", "Práctica de laboratorio", true, null, null, null)
                ),
                Instant.now(), Instant.now()
        );
        return f;
    }

    private void stubEstandar(EstandarFixture f) {
        lenient().when(estandarService.toDetalleDto(f.estandar)).thenReturn(f.detalleDto);
        lenient().when(grupoRepository.findByEstandarIdOrderByOrdenAsc(f.estandar.getId())).thenReturn(List.of(f.grupo));
        lenient().when(itemRepository.findByGrupoIdInOrderByOrdenAsc(anyCollection())).thenReturn(List.of(f.itemFormaA, f.itemFormaB));
        lenient().when(itemRepository.findByGrupoEstandarIdOrderByOrdenAsc(f.estandar.getId())).thenReturn(List.of(f.itemFormaA, f.itemFormaB));
        lenient().when(escalaRepository.findByEstandarIdOrderByOrdenAsc(f.estandar.getId()))
                .thenReturn(List.of(f.escalaANinguno, f.escalaAAlto, f.escalaBObserva, f.escalaBEjecuta));
        lenient().when(areaRepository.findByEstandarIdOrderByOrdenAsc(f.estandar.getId())).thenReturn(List.of(f.area311, f.area312));
    }

    private EstandarEscalaEvaluacionJpaEntity escala(EstandarJpaEntity est, EstandarFormaEvaluacion22JpaEntity forma, int orden, String cod, String etq) {
        EstandarEscalaEvaluacionJpaEntity e = new EstandarEscalaEvaluacionJpaEntity();
        e.setId(UUID.randomUUID());
        e.setEstandar(est);
        e.setFormaEvaluacion(forma);
        e.setOrden(orden);
        e.setCodigo(cod);
        e.setEtiqueta(etq);
        return e;
    }

    private EstandarDetalleDto.EscalaDto toEscalaDto(EstandarEscalaEvaluacionJpaEntity e) {
        return new EstandarDetalleDto.EscalaDto(
                e.getId(), e.getOrden(), e.getCodigo(), e.getEtiqueta(), null, false,
                e.getFormaEvaluacion() != null ? e.getFormaEvaluacion().getId() : null,
                e.getFormaEvaluacion() != null ? e.getFormaEvaluacion().getCodigo() : null
        );
    }

    private PlanEstudioFt001JpaEntity crearPlan(String nombre, String carreraNombre, String sigla, EstandarJpaEntity estandar) {
        CarreraJpaEntity c = new CarreraJpaEntity();
        c.setId(UUID.randomUUID());
        c.setNombre(carreraNombre);
        c.setSigla(sigla);

        PlanEstudioFt001JpaEntity p = new PlanEstudioFt001JpaEntity();
        p.setId(UUID.randomUUID());
        p.setCarrera(c);
        p.setEstandar(estandar);
        p.setNombrePlan(nombre);
        p.setEsMaestro(true);
        p.setActivo(true);
        planesDb.put(p.getId(), p);
        return p;
    }

    private AmbitoPracticaJpaEntity crearAmbito(String denom, String cat, boolean activo, InmuebleJpaEntity inmueble) {
        AmbitoPracticaJpaEntity a = new AmbitoPracticaJpaEntity();
        a.setId(UUID.randomUUID());
        a.setDenominacion(denom);
        a.setTipoCategoria(cat);
        a.setTipoAmbito("Laboratorio");
        a.setActivo(activo);
        a.setInmueble(inmueble);
        a.setCapacidadAlumnos(30);
        a.setDisponibilidadHoraria("Lunes a Viernes");
        return a;
    }

    private EspacioFisicoJpaEntity crearEspacio(String denom, String tipoCod, String tipoDenom, boolean activo, InmuebleJpaEntity inmueble) {
        TipoEspacioFisicoJpaEntity tipo = new TipoEspacioFisicoJpaEntity(UUID.randomUUID(), tipoCod, tipoDenom);
        EspacioFisicoJpaEntity e = new EspacioFisicoJpaEntity();
        e.setId(UUID.randomUUID());
        e.setDenominacion(denom);
        e.setTipoEspacio(tipo);
        e.setActivo(activo);
        e.setInmueble(inmueble);
        e.setCapacidadEstudiantes(25);
        return e;
    }

    private ActividadCurricularCatalogoDto.PlanAsociadoDto findPlanDto(ActividadCurricularCatalogoDto dto, UUID planId) {
        return dto.planesAsociados().stream()
                .filter(p -> p.planEstudioId().equals(planId))
                .findFirst()
                .orElseThrow();
    }
}
