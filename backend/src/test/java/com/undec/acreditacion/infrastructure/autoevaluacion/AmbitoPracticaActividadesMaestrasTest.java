package com.undec.acreditacion.infrastructure.autoevaluacion;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.undec.acreditacion.application.output.UserRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.AmbitoPracticaActividadMaestraJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.AmbitoPracticaJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularPlanRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAmbitoPracticaActividadMaestraRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAmbitoPracticaRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAutoevaluacionAmbitoActividadRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataAutoevaluacionCarreraAmbitoRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataConvenioInstitucionalRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataInmuebleRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.service.ValidarPrecedenciaAmbitosService;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCarreraRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataProcesoAcreditacionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AmbitoPracticaActividadesMaestrasTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private SpringDataAmbitoPracticaRepository ambitoRepository;

    @Mock
    private SpringDataAutoevaluacionCarreraAmbitoRepository autoevaluacionAmbitoRepository;

    @Mock
    private SpringDataInmuebleRepository inmuebleRepository;

    @Mock
    private SpringDataConvenioInstitucionalRepository convenioRepository;

    @Mock
    private ValidarPrecedenciaAmbitosService validarPrecedenciaAmbitosService;

    @Mock
    private SpringDataCarreraRepository carreraRepository;

    @Mock
    private SpringDataProcesoAcreditacionRepository procesoRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SpringDataAutoevaluacionAmbitoActividadRepository autoevaluacionAmbitoActividadRepository;

    @Mock
    private SpringDataActividadCurricularPlanRepository actividadCurricularRepository;

    @Mock
    private SpringDataAmbitoPracticaActividadMaestraRepository ambitoActividadMaestraRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        AmbitoPracticaController controller = new AmbitoPracticaController(
                ambitoRepository,
                autoevaluacionAmbitoRepository,
                inmuebleRepository,
                convenioRepository,
                validarPrecedenciaAmbitosService,
                carreraRepository,
                procesoRepository,
                userRepository,
                autoevaluacionAmbitoActividadRepository,
                actividadCurricularRepository,
                ambitoActividadMaestraRepository
        );
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new AutoevaluacionExceptionHandler())
                .build();

        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(new UsernamePasswordAuthenticationToken(
                "aea@undec.edu.ar",
                "secret",
                List.of(new SimpleGrantedAuthority("ROLE_AEA"))
        ));
        SecurityContextHolder.setContext(ctx);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("PUT vincula 2 asignaturas a ámbito INTERNO y GET /por-actividad devuelve ese ámbito")
    void debeVincularYConsultarAmbitosPorActividadCurricular() throws Exception {
        UUID ambitoId = UUID.randomUUID();
        UUID act1Id = UUID.randomUUID();
        UUID act2Id = UUID.randomUUID();

        AmbitoPracticaJpaEntity laboratorio = new AmbitoPracticaJpaEntity();
        laboratorio.setId(ambitoId);
        laboratorio.setDenominacion("Laboratorio de Química Orgánica");
        laboratorio.setTipoCategoria("INTERNO");
        laboratorio.setEsMaestro(true);
        laboratorio.setActivo(true);
        laboratorio.setCreadoEn(Instant.now());
        laboratorio.setActualizadoEn(Instant.now());

        PlanEstudioFt001JpaEntity plan = new PlanEstudioFt001JpaEntity();
        plan.setId(UUID.randomUUID());
        plan.setNombrePlan("Plan 2024");

        ActividadCurricularPlanJpaEntity act1 = new ActividadCurricularPlanJpaEntity();
        act1.setId(act1Id);
        act1.setCodigo("Q101");
        act1.setNombre("Química General");
        act1.setPlanEstudio(plan);

        ActividadCurricularPlanJpaEntity act2 = new ActividadCurricularPlanJpaEntity();
        act2.setId(act2Id);
        act2.setCodigo("Q202");
        act2.setNombre("Química Orgánica");
        act2.setPlanEstudio(plan);

        when(ambitoRepository.findById(ambitoId)).thenReturn(Optional.of(laboratorio));
        when(actividadCurricularRepository.findAllById(any())).thenReturn(List.of(act1, act2));
        when(ambitoActividadMaestraRepository.findByAmbitoPracticaId(ambitoId)).thenReturn(List.of());
        when(ambitoActividadMaestraRepository.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(put("/api/ambitos-practica/{ambitoId}/actividades-maestras", ambitoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("actividadCurricularIds", List.of(act1Id.toString(), act2Id.toString()))
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].actividadCurricularId", is(act1Id.toString())))
                .andExpect(jsonPath("$[1].actividadCurricularId", is(act2Id.toString())));

        when(ambitoActividadMaestraRepository.findAmbitosActivosByActividadCurricularId(act1Id))
                .thenReturn(List.of(laboratorio));

        mockMvc.perform(get("/api/ambitos-practica/por-actividad/{actividadId}", act1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is(ambitoId.toString())))
                .andExpect(jsonPath("$[0].denominacion", is("Laboratorio de Química Orgánica")));
    }

    @Test
    @DisplayName("Review Focus #5: omite ámbitos desvinculados o inactivos al consultar /por-actividad")
    void debeOmitirAmbitosDesvinculadosOInactivosAlConsultarPorActividad() throws Exception {
        UUID ambitoId = UUID.randomUUID();
        UUID actId = UUID.randomUUID();

        AmbitoPracticaJpaEntity laboratorioInactivo = new AmbitoPracticaJpaEntity();
        laboratorioInactivo.setId(ambitoId);
        laboratorioInactivo.setDenominacion("Laboratorio Cerrado");
        laboratorioInactivo.setTipoCategoria("INTERNO");
        laboratorioInactivo.setEsMaestro(true);
        laboratorioInactivo.setActivo(false);

        when(ambitoActividadMaestraRepository.findAmbitosActivosByActividadCurricularId(actId))
                .thenReturn(List.of(laboratorioInactivo));

        mockMvc.perform(get("/api/ambitos-practica/por-actividad/{actividadId}", actId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        AmbitoPracticaJpaEntity laboratorioDesvinculado = new AmbitoPracticaJpaEntity();
        laboratorioDesvinculado.setId(ambitoId);
        laboratorioDesvinculado.setDenominacion("Laboratorio Activo Sin Vínculo");
        laboratorioDesvinculado.setTipoCategoria("INTERNO");
        laboratorioDesvinculado.setEsMaestro(true);
        laboratorioDesvinculado.setActivo(true);

        ActividadCurricularPlanJpaEntity act = new ActividadCurricularPlanJpaEntity();
        act.setId(actId);
        act.setNombre("Biología");

        AmbitoPracticaActividadMaestraJpaEntity vinculoPrevio =
                new AmbitoPracticaActividadMaestraJpaEntity(UUID.randomUUID(), laboratorioDesvinculado, act, null);

        when(ambitoRepository.findById(ambitoId)).thenReturn(Optional.of(laboratorioDesvinculado));
        when(ambitoActividadMaestraRepository.findByAmbitoPracticaId(ambitoId)).thenReturn(List.of(vinculoPrevio));

        mockMvc.perform(put("/api/ambitos-practica/{ambitoId}/actividades-maestras", ambitoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("actividadCurricularIds", List.of())
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        when(ambitoActividadMaestraRepository.findAmbitosActivosByActividadCurricularId(actId))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/ambitos-practica/por-actividad/{actividadId}", actId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("PUT rechaza vincular una actividad de plan clonado de proceso a un ámbito maestro")
    void debeRechazarActividadDePlanClonadoEnAmbitoMaestro() throws Exception {
        UUID ambitoId = UUID.randomUUID();
        UUID actClonadaId = UUID.randomUUID();

        AmbitoPracticaJpaEntity laboratorioMaestro = new AmbitoPracticaJpaEntity();
        laboratorioMaestro.setId(ambitoId);
        laboratorioMaestro.setDenominacion("Laboratorio Maestro");
        laboratorioMaestro.setTipoCategoria("INTERNO");
        laboratorioMaestro.setEsMaestro(true);
        laboratorioMaestro.setActivo(true);

        PlanEstudioFt001JpaEntity planClonado = new PlanEstudioFt001JpaEntity();
        planClonado.setId(UUID.randomUUID());
        planClonado.setNombrePlan("Plan 2024 (Clonado)");
        planClonado.setEsMaestro(false);
        planClonado.setProcesoId(UUID.randomUUID());

        ActividadCurricularPlanJpaEntity actClonada = new ActividadCurricularPlanJpaEntity();
        actClonada.setId(actClonadaId);
        actClonada.setNombre("Física Clonada");
        actClonada.setPlanEstudio(planClonado);

        when(ambitoRepository.findById(ambitoId)).thenReturn(Optional.of(laboratorioMaestro));
        when(actividadCurricularRepository.findAllById(any())).thenReturn(List.of(actClonada));

        mockMvc.perform(put("/api/ambitos-practica/{ambitoId}/actividades-maestras", ambitoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("actividadCurricularIds", List.of(actClonadaId.toString()))
                        )))
                .andExpect(status().isUnprocessableEntity());
    }
}
