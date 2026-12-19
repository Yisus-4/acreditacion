package com.undec.acreditacion.infrastructure.institucion;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.designacion.persistence.DepartamentoAcademicoJpaEntity;
import com.undec.acreditacion.infrastructure.designacion.persistence.SpringDataDepartamentoAcademicoRepository;
import com.undec.acreditacion.infrastructure.institucion.dto.GuardarActualizacionDocenteGt009Request;
import com.undec.acreditacion.infrastructure.institucion.persistence.ActualizacionDocenteGt009JpaEntity;
import com.undec.acreditacion.infrastructure.institucion.persistence.SpringDataActualizacionDocenteGt009Repository;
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
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ActualizacionDocenteGt009ControllerTest {

    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Mock
    private SpringDataActualizacionDocenteGt009Repository repository;

    @Mock
    private SpringDataDepartamentoAcademicoRepository departamentoRepository;

    private ActualizacionDocenteGt009Controller controller;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        controller = new ActualizacionDocenteGt009Controller(repository, departamentoRepository);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new InstitucionExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /api/institucion/actualizacion-docente crea registro GT-009 con campos obligatorios y opcionales")
    void debeCrearRegistroActualizacionDocenteConCamposObligatorios() throws Exception {
        UUID deptoId = UUID.randomUUID();
        DepartamentoAcademicoJpaEntity depto = new DepartamentoAcademicoJpaEntity();
        depto.setId(deptoId);
        depto.setCodigo("DCBE");
        depto.setDenominacion("Departamento de Ciencias Básicas y Tecnológicas");

        when(departamentoRepository.findById(deptoId)).thenReturn(Optional.of(depto));
        when(repository.save(any(ActualizacionDocenteGt009JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        GuardarActualizacionDocenteGt009Request req = new GuardarActualizacionDocenteGt009Request(
                "Diplomatura en Evaluación por Competencias",
                "POSGRADO",
                2026,
                LocalDate.of(2026, 4, 1),
                LocalDate.of(2026, 10, 30),
                120,
                "UNdeC - Secretaría Académica",
                deptoId,
                "RCS 045/2026",
                28,
                "Docentes de carreras de grado acreditables",
                "Fortalecer prácticas de evaluación formativa",
                "Modalidad híbrida"
        );

        mockMvc.perform(post("/api/institucion/actualizacion-docente")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.denominacion", is("Diplomatura en Evaluación por Competencias")))
                .andExpect(jsonPath("$.tipoActividad", is("POSGRADO")))
                .andExpect(jsonPath("$.anio", is(2026)))
                .andExpect(jsonPath("$.cargaHoraria", is(120)))
                .andExpect(jsonPath("$.institucionOrganizadora", is("UNdeC - Secretaría Académica")))
                .andExpect(jsonPath("$.departamentoAcademicoId", is(deptoId.toString())))
                .andExpect(jsonPath("$.departamentoAcademicoNombre", is("Departamento de Ciencias Básicas y Tecnológicas")))
                .andExpect(jsonPath("$.resolucionAprobacion", is("RCS 045/2026")))
                .andExpect(jsonPath("$.cantidadDocentesParticipantes", is(28)))
                .andExpect(jsonPath("$.destinatarios", is("Docentes de carreras de grado acreditables")))
                .andExpect(jsonPath("$.observaciones", is("Modalidad híbrida")))
                .andExpect(jsonPath("$.activo", is(true)));

        ArgumentCaptor<ActualizacionDocenteGt009JpaEntity> captor =
                ArgumentCaptor.forClass(ActualizacionDocenteGt009JpaEntity.class);
        verify(repository).save(captor.capture());
        assertTrue(captor.getValue().isActivo());
        assertEquals(deptoId, captor.getValue().getDepartamentoAcademico().getId());
    }

    @Test
    @DisplayName("Rechaza registros GT-009 sin denominación, con tipo inválido o año inválido")
    void debeRechazarRegistroSinDenominacionOAnioInvalido() throws Exception {
        GuardarActualizacionDocenteGt009Request sinDenominacion = new GuardarActualizacionDocenteGt009Request(
                "   ",
                "CURSO",
                2026,
                null, null, 20, "UNdeC", null, null, 10, null, null, null
        );
        assertThrows(DomainValidationException.class, () -> controller.crear(sinDenominacion));

        GuardarActualizacionDocenteGt009Request anioInvalido = new GuardarActualizacionDocenteGt009Request(
                "Taller de Didáctica",
                "TALLER",
                1800,
                null, null, 16, "UNdeC", null, null, 15, null, null, null
        );
        assertThrows(DomainValidationException.class, () -> controller.crear(anioInvalido));

        mockMvc.perform(post("/api/institucion/actualizacion-docente")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(anioInvalido)))
                .andExpect(status().isBadRequest());

        GuardarActualizacionDocenteGt009Request tipoInvalido = new GuardarActualizacionDocenteGt009Request(
                "Seminario X",
                "INVALIDO",
                2026,
                null, null, 8, "UNdeC", null, null, 5, null, null, null
        );
        assertThrows(DomainValidationException.class, () -> controller.crear(tipoInvalido));
    }

    @Test
    @DisplayName("GET /api/institucion/actualizacion-docente filtra por año, tipo y texto")
    void debeListarFiltradoPorAnioYTipo() throws Exception {
        ActualizacionDocenteGt009JpaEntity entity = new ActualizacionDocenteGt009JpaEntity();
        entity.setId(UUID.randomUUID());
        entity.setDenominacion("Curso de Actualización en Laboratorios");
        entity.setTipoActividad("CURSO");
        entity.setAnio(2026);
        entity.setCargaHoraria(40);
        entity.setInstitucionOrganizadora("UNdeC");
        entity.setActivo(true);
        entity.setCreadoEn(Instant.now());
        entity.setActualizadoEn(Instant.now());

        when(repository.buscar(2026, "CURSO", "laboratorios")).thenReturn(List.of(entity));

        mockMvc.perform(get("/api/institucion/actualizacion-docente")
                        .param("anio", "2026")
                        .param("tipo", "curso")
                        .param("q", "laboratorios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].denominacion", is("Curso de Actualización en Laboratorios")))
                .andExpect(jsonPath("$[0].tipoActividad", is("CURSO")))
                .andExpect(jsonPath("$[0].anio", is(2026)));
    }

    @Test
    @DisplayName("PUT /{id} actualiza registro y PATCH /{id}/estado cambia su estado activo")
    void debeActualizarYCambiarEstadoRegistro() throws Exception {
        UUID id = UUID.randomUUID();
        ActualizacionDocenteGt009JpaEntity entity = new ActualizacionDocenteGt009JpaEntity();
        entity.setId(id);
        entity.setDenominacion("Taller Inicial");
        entity.setTipoActividad("TALLER");
        entity.setAnio(2025);
        entity.setActivo(true);
        entity.setCreadoEn(Instant.now());
        entity.setActualizadoEn(Instant.now());

        when(repository.findById(id)).thenReturn(Optional.of(entity));
        when(repository.save(any(ActualizacionDocenteGt009JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        GuardarActualizacionDocenteGt009Request update = new GuardarActualizacionDocenteGt009Request(
                "Taller Actualizado",
                "CONGRESO",
                2026,
                null, null, 30, "CONEAU", null, "RR 12/2026", 45, "Docentes", "Actualizar contenidos", "OK"
        );

        mockMvc.perform(put("/api/institucion/actualizacion-docente/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.denominacion", is("Taller Actualizado")))
                .andExpect(jsonPath("$.tipoActividad", is("CONGRESO")))
                .andExpect(jsonPath("$.anio", is(2026)));

        mockMvc.perform(patch("/api/institucion/actualizacion-docente/{id}/estado", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"activo\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo", is(false)));

        assertFalse(entity.isActivo());
    }
}
