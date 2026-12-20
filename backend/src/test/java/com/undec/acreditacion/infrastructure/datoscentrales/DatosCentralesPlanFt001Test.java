package com.undec.acreditacion.infrastructure.datoscentrales;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.undec.acreditacion.domain.entities.EstadoVigenciaEstandar;
import com.undec.acreditacion.domain.entities.EstadoVigenciaPlan;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.autoevaluacion.AutoevaluacionExceptionHandler;
import com.undec.acreditacion.infrastructure.autoevaluacion.PlanEstudioController;
import com.undec.acreditacion.infrastructure.autoevaluacion.dto.PlanEstudioFt001Dto;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularPlanRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAmbitoPracticaRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEspacioFisicoRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.ActualizarAsignaturaPlanService;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.CrearAsignaturaPlanService;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.EliminarAsignaturaPlanService;
import com.undec.acreditacion.infrastructure.datoscentrales.dto.CrearPlanEstudioMaestroRequest;
import com.undec.acreditacion.infrastructure.datoscentrales.dto.PlanEstudioMaestroDto;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.SpringDataCuerpoAcademicoMaestroRepository;
import com.undec.acreditacion.infrastructure.datoscentrales.service.DatosCentralesService;
import com.undec.acreditacion.infrastructure.estandares.persistence.EstandarJpaEntity;
import com.undec.acreditacion.infrastructure.estandares.persistence.SpringDataEstandarRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCarreraRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataProcesoAcreditacionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DatosCentralesPlanFt001Test {

    @Mock
    private SpringDataPlanEstudioFt001Repository planRepository;
    @Mock
    private SpringDataCuerpoAcademicoMaestroRepository cuerpoAcademicoRepository;
    @Mock
    private SpringDataEspacioFisicoRepository espacioFisicoRepository;
    @Mock
    private SpringDataAmbitoPracticaRepository ambitoPracticaRepository;
    @Mock
    private SpringDataCarreraRepository carreraRepository;
    @Mock
    private SpringDataActividadCurricularPlanRepository actividadRepository;
    @Mock
    private SpringDataEstandarRepository estandarRepository;
    @Mock
    private SpringDataProcesoAcreditacionRepository procesoRepository;

    private DatosCentralesService service;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        service = new DatosCentralesService(
                planRepository,
                cuerpoAcademicoRepository,
                espacioFisicoRepository,
                ambitoPracticaRepository,
                carreraRepository,
                actividadRepository,
                null,
                estandarRepository
        );
    }

    @Test
    @DisplayName("Debe persistir duración en años/meses, orientaciones FT-001 y preseleccionar estándar vigente")
    void debePersistirDuracionAniosMesesYOrientacionesYPreseleccionarEstandarVigente() {
        UUID carreraId = UUID.randomUUID();
        UUID estandarId = UUID.randomUUID();

        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(carreraId);
        carrera.setNombre("Ingeniería en Sistemas");
        carrera.setSigla("ISI");

        EstandarJpaEntity estandarVigente = new EstandarJpaEntity();
        estandarVigente.setId(estandarId);
        estandarVigente.setCarrera(carrera);
        estandarVigente.setNombre("Estándar ISI RM 1559/21");
        estandarVigente.setResolucionMinisterial("RM 1559/21");
        estandarVigente.setEstadoVigencia(EstadoVigenciaEstandar.VIGENTE);

        String orientacionesJson = """
                [
                  {"denominacion":"Sistemas de Información","resolucionAprobacion":"Ord. HCS 010/25","observaciones":"Obligatoria desde 4°"},
                  {"denominacion":"Ciencia de Datos","resolucionAprobacion":"Ord. HCS 011/25","observaciones":"Optativa"}
                ]
                """.trim();

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(carrera));
        when(estandarRepository.findByCarreraIdAndEstadoVigencia(carreraId, EstadoVigenciaEstandar.VIGENTE))
                .thenReturn(Optional.of(estandarVigente));
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        CrearPlanEstudioMaestroRequest req = new CrearPlanEstudioMaestroRequest(
                carreraId,
                "Plan 2026",
                "Ord. HCS 015/26",
                2026,
                2027,
                5,
                2800,
                1000,
                3800,
                180,
                orientacionesJson,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                6,
                null
        );

        PlanEstudioMaestroDto dto = service.crearPlanEstudioMaestro(req);

        ArgumentCaptor<PlanEstudioFt001JpaEntity> captor = ArgumentCaptor.forClass(PlanEstudioFt001JpaEntity.class);
        verify(planRepository).save(captor.capture());
        PlanEstudioFt001JpaEntity guardado = captor.getValue();

        assertEquals(estandarId, guardado.getEstandar().getId());
        assertEquals(5, guardado.getDuracionAnios());
        assertEquals(6, guardado.getDuracionMeses());
        assertEquals(3800, guardado.getHorasTotales());
        assertEquals(orientacionesJson, guardado.getOrientacionesJson());

        assertEquals(estandarId, dto.estandarId());
        assertEquals("Estándar ISI RM 1559/21", dto.estandarNombre());
        assertEquals("RM 1559/21", dto.estandarResolucion());
        assertEquals(5, dto.duracionAnios());
        assertEquals(6, dto.duracionMeses());
        assertEquals(3800, dto.horasTotales());
        assertEquals(orientacionesJson, dto.orientacionesJson());
    }

    @Test
    @DisplayName("Debe rechazar duracionMeses fuera de rango (0..11) al crear y actualizar plan")
    void debeRechazarDuracionMesesFueraDeRango() {
        UUID carreraId = UUID.randomUUID();
        UUID planId = UUID.randomUUID();

        CrearPlanEstudioMaestroRequest reqInvalidaAlta = new CrearPlanEstudioMaestroRequest(
                carreraId, "Plan Inválido", "RES-01", 2026, 2026, 5,
                null, null, 3600, null, null, null, null, null,
                null, null, null, null, null,
                15, null
        );

        assertThrows(DomainValidationException.class,
                () -> service.crearPlanEstudioMaestro(reqInvalidaAlta));

        CrearPlanEstudioMaestroRequest reqNegativa = new CrearPlanEstudioMaestroRequest(
                carreraId, "Plan Negativo", "RES-02", 2026, 2026, 5,
                null, null, 3600, null, null, null, null, null,
                null, null, null, null, null,
                -1, null
        );

        assertThrows(DomainValidationException.class,
                () -> service.crearPlanEstudioMaestro(reqNegativa));

        verify(planRepository, never()).save(any());

        PlanEstudioFt001JpaEntity existente = new PlanEstudioFt001JpaEntity();
        existente.setId(planId);
        existente.setEsMaestro(true);
        existente.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);
        lenient().when(planRepository.findById(planId)).thenReturn(Optional.of(existente));

        assertThrows(DomainValidationException.class,
                () -> service.actualizarPlanEstudioMaestro(planId, reqInvalidaAlta));
    }

    @Test
    @DisplayName("Debe actualizar duracionMeses, orientacionesJson y validar estandarId de la misma carrera")
    void debeActualizarDuracionMesesYOrientacionesYValidarEstandar() {
        UUID carreraId = UUID.randomUUID();
        UUID otraCarreraId = UUID.randomUUID();
        UUID planId = UUID.randomUUID();
        UUID estandarOtroId = UUID.randomUUID();

        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(carreraId);
        carrera.setNombre("Ingeniería Agronómica");

        CarreraJpaEntity otraCarrera = new CarreraJpaEntity();
        otraCarrera.setId(otraCarreraId);
        otraCarrera.setNombre("Abogacía");

        EstandarJpaEntity estandarAjeno = new EstandarJpaEntity();
        estandarAjeno.setId(estandarOtroId);
        estandarAjeno.setCarrera(otraCarrera);

        PlanEstudioFt001JpaEntity existente = new PlanEstudioFt001JpaEntity();
        existente.setId(planId);
        existente.setCarrera(carrera);
        existente.setNombrePlan("Plan 2020");
        existente.setEsMaestro(true);
        existente.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);
        existente.setCreadoEn(Instant.now());

        String nuevasOrientaciones = "[{\"denominacion\":\"Producción Vegetal\",\"resolucionAprobacion\":\"Ord. 20/26\",\"observaciones\":\"\"}]";

        when(planRepository.findById(planId)).thenReturn(Optional.of(existente));
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(estandarRepository.findById(estandarOtroId)).thenReturn(Optional.of(estandarAjeno));

        CrearPlanEstudioMaestroRequest reqAjeno = new CrearPlanEstudioMaestroRequest(
                carreraId, "Plan 2020 Rev", "Ord. 20/26", 2020, 2021, 5,
                null, null, 3400, null, nuevasOrientaciones, null, null, null,
                null, null, null, null, null,
                4, estandarOtroId
        );
        assertThrows(DomainValidationException.class,
                () -> service.actualizarPlanEstudioMaestro(planId, reqAjeno));

        CrearPlanEstudioMaestroRequest reqOk = new CrearPlanEstudioMaestroRequest(
                carreraId, "Plan 2020 Rev", "Ord. 20/26", 2020, 2021, 5,
                null, null, 3400, null, nuevasOrientaciones, null, null, null,
                null, null, null, null, null,
                4, null
        );
        PlanEstudioMaestroDto actualizado = service.actualizarPlanEstudioMaestro(planId, reqOk);

        assertEquals(4, actualizado.duracionMeses());
        assertEquals(nuevasOrientaciones, actualizado.orientacionesJson());
    }

    @Test
    @DisplayName("PlanEstudioController debe exponer y validar duracionMeses en POST y PUT")
    void debeValidarYExponerDuracionMesesEnController() throws Exception {
        PlanEstudioController controller = new PlanEstudioController(
                planRepository,
                actividadRepository,
                carreraRepository,
                procesoRepository,
                mock(CrearAsignaturaPlanService.class),
                mock(ActualizarAsignaturaPlanService.class),
                mock(EliminarAsignaturaPlanService.class),
                null,
                null,
                null,
                estandarRepository,
                null
        );
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new AutoevaluacionExceptionHandler())
                .build();

        UUID carreraId = UUID.randomUUID();
        UUID planId = UUID.randomUUID();
        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(carreraId);
        carrera.setNombre("Lic. en Sistemas");

        EstandarJpaEntity estandar = new EstandarJpaEntity();
        estandar.setId(UUID.randomUUID());
        estandar.setCarrera(carrera);
        estandar.setNombre("Estándar Lic. Sistemas");

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(carrera));
        when(estandarRepository.findByCarreraIdAndEstadoVigencia(carreraId, EstadoVigenciaEstandar.VIGENTE))
                .thenReturn(Optional.of(estandar));
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        PlanEstudioFt001Dto dtoValido = new PlanEstudioFt001Dto(
                planId, carreraId, null, null, "Plan 2026", "Ord. 01/26",
                2026, 2026, 4, "[{\"denominacion\":\"Redes\",\"resolucionAprobacion\":\"Ord. 02/26\",\"observaciones\":\"\"}]",
                null, null, null, null, 3200, null, null, null, null, null, null, null,
                true, List.of(), null, null, null, null, null, 6
        );

        mockMvc.perform(post("/api/planes-estudio")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dtoValido)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.duracionMeses").value(6));

        PlanEstudioFt001Dto dtoInvalido = new PlanEstudioFt001Dto(
                planId, carreraId, null, null, "Plan 2026", "Ord. 01/26",
                2026, 2026, 4, "[]",
                null, null, null, null, 3200, null, null, null, null, null, null, null,
                true, List.of(), null, null, null, null, null, 12
        );

        mockMvc.perform(post("/api/planes-estudio")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dtoInvalido)))
                .andExpect(status().isUnprocessableEntity());

        PlanEstudioFt001JpaEntity existente = new PlanEstudioFt001JpaEntity();
        existente.setId(planId);
        existente.setCarrera(carrera);
        existente.setEsMaestro(true);
        when(planRepository.findById(planId)).thenReturn(Optional.of(existente));

        mockMvc.perform(put("/api/planes-estudio/" + planId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dtoInvalido)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    @DisplayName("Al cambiar de carrera en edición con estandarId nulo debe re-resolver estándar vigente o limpiar el anterior")
    void debeReasignarOLimpiarEstandarAlCambiarCarreraConEstandarIdNulo() {
        UUID planId = UUID.randomUUID();
        UUID carreraAId = UUID.randomUUID();
        UUID carreraBId = UUID.randomUUID();
        UUID carreraCId = UUID.randomUUID();

        CarreraJpaEntity carreraA = new CarreraJpaEntity();
        carreraA.setId(carreraAId);
        carreraA.setNombre("Carrera A");

        CarreraJpaEntity carreraB = new CarreraJpaEntity();
        carreraB.setId(carreraBId);
        carreraB.setNombre("Carrera B");

        CarreraJpaEntity carreraC = new CarreraJpaEntity();
        carreraC.setId(carreraCId);
        carreraC.setNombre("Carrera C");

        EstandarJpaEntity estandarA = new EstandarJpaEntity();
        estandarA.setId(UUID.randomUUID());
        estandarA.setCarrera(carreraA);
        estandarA.setNombre("Estándar A");

        EstandarJpaEntity estandarB = new EstandarJpaEntity();
        estandarB.setId(UUID.randomUUID());
        estandarB.setCarrera(carreraB);
        estandarB.setNombre("Estándar B");
        estandarB.setEstadoVigencia(EstadoVigenciaEstandar.VIGENTE);

        PlanEstudioFt001JpaEntity plan = new PlanEstudioFt001JpaEntity();
        plan.setId(planId);
        plan.setCarrera(carreraA);
        plan.setEstandar(estandarA);
        plan.setNombrePlan("Plan Original");
        plan.setEsMaestro(true);
        plan.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);
        plan.setCreadoEn(Instant.now());

        when(planRepository.findById(planId)).thenReturn(Optional.of(plan));
        when(carreraRepository.findById(carreraBId)).thenReturn(Optional.of(carreraB));
        when(carreraRepository.findById(carreraCId)).thenReturn(Optional.of(carreraC));
        when(estandarRepository.findByCarreraIdAndEstadoVigencia(carreraBId, EstadoVigenciaEstandar.VIGENTE))
                .thenReturn(Optional.of(estandarB));
        when(estandarRepository.findByCarreraIdAndEstadoVigencia(carreraCId, EstadoVigenciaEstandar.VIGENTE))
                .thenReturn(Optional.empty());
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        CrearPlanEstudioMaestroRequest reqHaciaB = new CrearPlanEstudioMaestroRequest(
                carreraBId, "Plan Movido a B", "Ord. B", 2026, 2026, 5,
                null, null, 3500, null, "[]", null, null, null,
                null, null, null, null, null,
                3, null
        );
        PlanEstudioMaestroDto haciaB = service.actualizarPlanEstudioMaestro(planId, reqHaciaB);
        assertEquals(carreraBId, haciaB.carreraId());
        assertEquals(estandarB.getId(), haciaB.estandarId());
        assertEquals("Estándar B", haciaB.estandarNombre());

        CrearPlanEstudioMaestroRequest reqHaciaC = new CrearPlanEstudioMaestroRequest(
                carreraCId, "Plan Movido a C", "Ord. C", 2026, 2026, 5,
                null, null, 3500, null, "[]", null, null, null,
                null, null, null, null, null,
                3, null
        );
        PlanEstudioMaestroDto haciaC = service.actualizarPlanEstudioMaestro(planId, reqHaciaC);
        assertEquals(carreraCId, haciaC.carreraId());
        assertNull(haciaC.estandarId());
        assertNull(plan.getEstandar());
    }

    @Test
    @DisplayName("SincronizacionBidireccionalPlanService debe propagar duracionMeses y orientacionesJson a clones")
    void debePropagarDuracionMesesYOrientacionesAClones() {
        var syncService = new com.undec.acreditacion.infrastructure.autoevaluacion.service.SincronizacionBidireccionalPlanService(
                planRepository, actividadRepository
        );
        UUID masterId = UUID.randomUUID();
        String orientaciones = "[{\"denominacion\":\"IA\",\"resolucionAprobacion\":\"Ord. 99/26\",\"observaciones\":\"\"}]";

        PlanEstudioFt001JpaEntity master = new PlanEstudioFt001JpaEntity();
        master.setId(masterId);
        master.setEsMaestro(true);
        master.setNombrePlan("Plan Maestro");
        master.setDuracionAnios(5);
        master.setDuracionMeses(8);
        master.setOrientacionesJson(orientaciones);
        master.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);

        PlanEstudioFt001JpaEntity clon = new PlanEstudioFt001JpaEntity();
        clon.setId(UUID.randomUUID());
        clon.setEsMaestro(false);
        clon.setOrigenMaestroId(masterId);
        clon.setDuracionAnios(4);
        clon.setDuracionMeses(0);
        clon.setOrientacionesJson("[]");

        when(planRepository.findByOrigenMaestroIdAndActivoTrue(masterId)).thenReturn(List.of(clon));
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        syncService.propagarActualizacionPlan(master);

        assertEquals(5, clon.getDuracionAnios());
        assertEquals(8, clon.getDuracionMeses());
        assertEquals(orientaciones, clon.getOrientacionesJson());
        verify(planRepository).save(clon);
    }

    @Test
    @DisplayName("Debe permitir crear y actualizar plan sin nombrePlan ni codigoResolucion derivando etiqueta y guardando orientaciones con cargaHorariaMinima")
    void debePermitirCrearYActualizarPlanSinNombreNiResolucion() {
        UUID carreraId = UUID.randomUUID();
        UUID estandarId = UUID.randomUUID();
        UUID planId = UUID.randomUUID();

        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(carreraId);
        carrera.setNombre("Licenciatura en Sistemas");

        EstandarJpaEntity estandar = new EstandarJpaEntity();
        estandar.setId(estandarId);
        estandar.setCarrera(carrera);
        estandar.setNombre("Estándar Sistemas");
        estandar.setEstadoVigencia(EstadoVigenciaEstandar.VIGENTE);

        String orientaciones = "[{\"denominacion\":\"Sistemas de Información\",\"cargaHorariaMinima\":320}]";

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(carrera));
        when(estandarRepository.findByCarreraIdAndEstadoVigencia(carreraId, EstadoVigenciaEstandar.VIGENTE))
                .thenReturn(Optional.of(estandar));
        when(planRepository.save(any(PlanEstudioFt001JpaEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        CrearPlanEstudioMaestroRequest reqCrear = new CrearPlanEstudioMaestroRequest(
                carreraId, null, null, 2026, 2026, 5,
                null, null, 3400, null, orientaciones, null, null, null,
                null, null, null, null, null,
                0, null
        );
        PlanEstudioMaestroDto creado = service.crearPlanEstudioMaestro(reqCrear);
        assertEquals("Plan 2026", creado.nombrePlan());
        assertNull(creado.codigoResolucion());
        assertEquals(orientaciones, creado.orientacionesJson());

        PlanEstudioFt001JpaEntity existente = new PlanEstudioFt001JpaEntity();
        existente.setId(planId);
        existente.setCarrera(carrera);
        existente.setEstandar(estandar);
        existente.setNombrePlan("Plan 2026");
        existente.setEsMaestro(true);
        existente.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);
        existente.setCreadoEn(Instant.now());
        when(planRepository.findById(planId)).thenReturn(Optional.of(existente));

        CrearPlanEstudioMaestroRequest reqActualizar = new CrearPlanEstudioMaestroRequest(
                carreraId, null, null, 2027, 2027, 5,
                null, null, 3500, null, orientaciones, null, null, null,
                null, null, null, null, null,
                6, null
        );
        PlanEstudioMaestroDto actualizado = service.actualizarPlanEstudioMaestro(planId, reqActualizar);
        assertEquals("Plan 2027", actualizado.nombrePlan());
        assertEquals(orientaciones, actualizado.orientacionesJson());
    }
}
