package com.undec.acreditacion.infrastructure.autoevaluacion;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.autoevaluacion.dto.EquipamientoBibliotecaGt002Dto;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EquipamientoBibliotecaGt002JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEquipamientoBibliotecaGt002Repository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEspacioFisicoRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.SedeLocalizacionJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataSedeLocalizacionRepository;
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

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AutoevaluacionEquipamientoBibliotecaControllerTest {

    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Mock
    private SpringDataEquipamientoBibliotecaGt002Repository repository;

    @Mock
    private SpringDataSedeLocalizacionRepository sedeRepository;

    @Mock
    private SpringDataEspacioFisicoRepository espacioFisicoRepository;

    private AutoevaluacionEquipamientoBibliotecaController controller;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        controller = new AutoevaluacionEquipamientoBibliotecaController(
                repository,
                sedeRepository,
                espacioFisicoRepository
        );
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new AutoevaluacionExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST y GET crean y listan equipamiento didáctico maestro GT-002")
    void debeCrearYListarEquipamientoDidacticoMaestro() throws Exception {
        UUID sedeId = UUID.randomUUID();
        UUID espacioId = UUID.randomUUID();
        SedeLocalizacionJpaEntity sede = new SedeLocalizacionJpaEntity();
        sede.setId(sedeId);
        sede.setNombre("Campus Los Sarmientos");

        EspacioFisicoJpaEntity espacio = new EspacioFisicoJpaEntity();
        espacio.setId(espacioId);
        espacio.setDenominacion("Laboratorio de Física I");

        when(sedeRepository.findById(sedeId)).thenReturn(Optional.of(sede));
        when(espacioFisicoRepository.findById(espacioId)).thenReturn(Optional.of(espacio));
        when(repository.save(any(EquipamientoBibliotecaGt002JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        EquipamientoBibliotecaGt002Dto req = new EquipamientoBibliotecaGt002Dto(
                null,
                "Banco óptico láser",
                "EQUIPAMIENTO_DIDACTICO",
                sedeId,
                null,
                espacioId,
                null,
                6,
                null,
                "Equipamiento para prácticas de óptica geométrica y ondulatoria",
                "Lunes a Viernes 08:00 a 20:00",
                "OPERATIVO",
                "Departamento de Ciencias Básicas",
                "Calibrado en 2026",
                true,
                null,
                true,
                null,
                null
        );

        mockMvc.perform(post("/api/autoevaluacion/equipamiento-biblioteca")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.denominacion", is("Banco óptico láser")))
                .andExpect(jsonPath("$.tipoRecurso", is("EQUIPAMIENTO_DIDACTICO")))
                .andExpect(jsonPath("$.sedeNombre", is("Campus Los Sarmientos")))
                .andExpect(jsonPath("$.espacioFisicoNombre", is("Laboratorio de Física I")))
                .andExpect(jsonPath("$.cantidad", is(6)))
                .andExpect(jsonPath("$.esMaestro", is(true)))
                .andExpect(jsonPath("$.activo", is(true)));

        ArgumentCaptor<EquipamientoBibliotecaGt002JpaEntity> captor =
                ArgumentCaptor.forClass(EquipamientoBibliotecaGt002JpaEntity.class);
        verify(repository).save(captor.capture());
        assertTrue(captor.getValue().isEsMaestro());
        assertTrue(captor.getValue().isActivo());

        when(repository.buscarMaestros("EQUIPAMIENTO_DIDACTICO", "banco"))
                .thenReturn(List.of(captor.getValue()));

        mockMvc.perform(get("/api/autoevaluacion/equipamiento-biblioteca")
                        .param("tipo", "EQUIPAMIENTO_DIDACTICO")
                        .param("q", "banco"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].denominacion", is("Banco óptico láser")));
    }

    @Test
    @DisplayName("Rechaza equipamiento GT-002 sin denominación o tipo inválido con DomainValidationException")
    void debeValidarDenominacionYTipoObligatorios() throws Exception {
        EquipamientoBibliotecaGt002Dto sinDenominacion = new EquipamientoBibliotecaGt002Dto(
                null, "  ", "CENTRO_DOCUMENTACION", null, null, null, null,
                1, 100, null, null, "OPERATIVO", null, null, true, null, true, null, null
        );
        assertThrows(DomainValidationException.class, () -> controller.crear(sinDenominacion));

        EquipamientoBibliotecaGt002Dto sinTipo = new EquipamientoBibliotecaGt002Dto(
                null, "Biblioteca Central", "", null, null, null, null,
                1, 5000, null, null, "OPERATIVO", null, null, true, null, true, null, null
        );
        assertThrows(DomainValidationException.class, () -> controller.crear(sinTipo));

        EquipamientoBibliotecaGt002Dto tipoInvalido = new EquipamientoBibliotecaGt002Dto(
                null, "Proyector", "DESCONOCIDO", null, null, null, null,
                1, null, null, null, "OPERATIVO", null, null, true, null, true, null, null
        );
        mockMvc.perform(post("/api/autoevaluacion/equipamiento-biblioteca")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tipoInvalido)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    @DisplayName("PUT /{id} actualiza y DELETE /{id} da de baja lógica el ítem GT-002")
    void debePermitirActualizarYDarDeBajaLogica() throws Exception {
        UUID id = UUID.randomUUID();
        EquipamientoBibliotecaGt002JpaEntity entity = new EquipamientoBibliotecaGt002JpaEntity();
        entity.setId(id);
        entity.setDenominacion("Servidor Rack Anterior");
        entity.setTipoRecurso("RECURSO_INFORMATICO");
        entity.setCantidad(1);
        entity.setEstadoOperativo("OPERATIVO");
        entity.setEsMaestro(true);
        entity.setActivo(true);
        entity.setCreadoEn(Instant.now());
        entity.setActualizadoEn(Instant.now());

        when(repository.findById(id)).thenReturn(Optional.of(entity));
        when(repository.save(any(EquipamientoBibliotecaGt002JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        EquipamientoBibliotecaGt002Dto update = new EquipamientoBibliotecaGt002Dto(
                id,
                "Cluster de Cómputo Renovado",
                "RECURSO_INFORMATICO",
                null, null, null, null,
                4, null, "Nodos virtualizados", "24/7",
                "OPERATIVO", "Dirección de Informática", "Actualizado 2026",
                true, null, true, null, null
        );

        mockMvc.perform(put("/api/autoevaluacion/equipamiento-biblioteca/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.denominacion", is("Cluster de Cómputo Renovado")))
                .andExpect(jsonPath("$.cantidad", is(4)));

        assertEquals("Cluster de Cómputo Renovado", entity.getDenominacion());

        mockMvc.perform(delete("/api/autoevaluacion/equipamiento-biblioteca/{id}", id))
                .andExpect(status().isNoContent());

        assertFalse(entity.isActivo());
    }

    @Test
    @DisplayName("POST con procesoId y esMaestro=null crea registro de proceso (no maestro)")
    void debeCrearRegistroDeProcesoCuandoEsMaestroEsNull() throws Exception {
        UUID procesoId = UUID.randomUUID();
        when(repository.save(any(EquipamientoBibliotecaGt002JpaEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        EquipamientoBibliotecaGt002Dto req = new EquipamientoBibliotecaGt002Dto(
                null,
                "Espectrofotómetro UV-Vis",
                "EQUIPAMIENTO_DIDACTICO",
                null, null, null, null,
                2, null, "Uso exclusivo de proceso", null,
                "OPERATIVO", "Laboratorio Central", null,
                null, procesoId, true, null, null
        );

        mockMvc.perform(post("/api/autoevaluacion/equipamiento-biblioteca")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.esMaestro", is(false)))
                .andExpect(jsonPath("$.procesoId", is(procesoId.toString())));
    }
}
