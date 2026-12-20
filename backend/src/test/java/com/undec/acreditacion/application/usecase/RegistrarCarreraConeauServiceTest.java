package com.undec.acreditacion.application.usecase;

import com.undec.acreditacion.application.input.ActualizarCarreraCommand;
import com.undec.acreditacion.application.input.RegistrarCarreraCommand;
import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.EstadoCarrera;
import com.undec.acreditacion.domain.entities.ModalidadCarrera;
import com.undec.acreditacion.domain.entities.SedeLocalizacion;
import com.undec.acreditacion.domain.entities.TipoCarrera;
import com.undec.acreditacion.domain.entities.UnidadAcademica;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.SedeLocalizacionRepositoryPort;
import com.undec.acreditacion.domain.ports.UnidadAcademicaRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RegistrarCarreraConeauServiceTest {

    private CarreraRepositoryPort carreraRepository;
    private UnidadAcademicaRepositoryPort unidadAcademicaRepository;
    private SedeLocalizacionRepositoryPort sedeLocalizacionRepository;
    private RegistrarCarreraService registrarCarreraService;
    private ActualizarCarreraService actualizarCarreraService;

    @BeforeEach
    void setUp() {
        carreraRepository = mock(CarreraRepositoryPort.class);
        unidadAcademicaRepository = mock(UnidadAcademicaRepositoryPort.class);
        sedeLocalizacionRepository = mock(SedeLocalizacionRepositoryPort.class);
        registrarCarreraService = new RegistrarCarreraService(
                carreraRepository,
                unidadAcademicaRepository,
                sedeLocalizacionRepository
        );
        actualizarCarreraService = new ActualizarCarreraService(
                carreraRepository,
                sedeLocalizacionRepository
        );
    }

    @Test
    @DisplayName("Review Focus #1: debe rechazar sede perteneciente a otra Unidad Académica CONEAU")
    void debeRechazarSedeDeOtraUnidadAcademica() {
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID ua2Id = UUID.randomUUID();
        UUID sedeUa2Id = UUID.randomUUID();

        SedeLocalizacion sedeUa2 = SedeLocalizacion.rehydrate(
                sedeUa2Id,
                UUID.randomUUID(),
                ua2Id,
                "Unidad Académica 2",
                "Sede Anexo",
                "Av. Siempre Viva",
                "123",
                null,
                "5360",
                1L,
                1L,
                1L,
                true,
                true,
                Instant.now(),
                Instant.now()
        );

        when(unidadAcademicaRepository.findById(escuelaId)).thenReturn(Optional.of(mock(UnidadAcademica.class)));
        when(carreraRepository.existsByUnidadAcademicaIdAndNombre(escuelaId, "Ingeniería Agronómica")).thenReturn(false);
        when(sedeLocalizacionRepository.findByIds(List.of(sedeUa2Id))).thenReturn(List.of(sedeUa2));

        RegistrarCarreraCommand command = new RegistrarCarreraCommand(
                escuelaId,
                "Ingeniería Agronómica",
                "IA",
                "Ciencias Agrarias",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Ingeniero Agrónomo",
                5,
                "Desc",
                List.of(sedeUa2Id),
                ua1Id,
                0,
                TipoCarrera.GRADO,
                UUID.randomUUID(),
                null,
                "RM 100/2020",
                2010,
                2011
        );

        assertThrows(DomainValidationException.class, () -> registrarCarreraService.registrar(command));
        verify(carreraRepository, never()).save(any(Carrera.class));
    }

    @Test
    @DisplayName("Debe rechazar sede de otra UA al actualizar carrera CONEAU")
    void debeRechazarSedeDeOtraUnidadAcademicaAlActualizar() {
        UUID carreraId = UUID.randomUUID();
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID ua2Id = UUID.randomUUID();
        UUID sedeUa2Id = UUID.randomUUID();

        Carrera existente = Carrera.registrarConeau(
                ua1Id,
                escuelaId,
                "Contador Público",
                "CP",
                TipoCarrera.GRADO,
                "Ciencias Económicas",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Contador Público",
                null,
                null,
                "RM 200/2020",
                5,
                0,
                2015,
                2016,
                null,
                List.of()
        );

        SedeLocalizacion sedeUa2 = SedeLocalizacion.rehydrate(
                sedeUa2Id,
                UUID.randomUUID(),
                ua2Id,
                "Unidad Académica 2",
                "Sede Norte",
                "Calle 1",
                "10",
                null,
                "5360",
                1L,
                1L,
                1L,
                true,
                true,
                Instant.now(),
                Instant.now()
        );

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(existente));
        when(sedeLocalizacionRepository.findByIds(List.of(sedeUa2Id))).thenReturn(List.of(sedeUa2));

        ActualizarCarreraCommand command = new ActualizarCarreraCommand(
                carreraId,
                "Contador Público",
                "CP",
                "Ciencias Económicas",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Contador Público",
                5,
                null,
                true,
                List.of(sedeUa2Id),
                ua1Id,
                0,
                TipoCarrera.GRADO,
                null,
                null,
                "RM 200/2020",
                2015,
                2016
        );

        assertThrows(DomainValidationException.class, () -> actualizarCarreraService.actualizar(command));
        verify(carreraRepository, never()).save(any(Carrera.class));
    }

    @Test
    @DisplayName("Debe persistir todos los campos CONEAU y permitir sede perteneciente a la misma UA")
    void debePersistirCamposConeauYSedeValida() {
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID sedeUa1Id = UUID.randomUUID();
        UUID tituloTroncalId = UUID.randomUUID();

        SedeLocalizacion sedeUa1 = SedeLocalizacion.rehydrate(
                sedeUa1Id,
                UUID.randomUUID(),
                ua1Id,
                "Unidad Académica 1",
                "Campus Los Sarmientos",
                "Ruta Los Sarmientos",
                "Km 2",
                null,
                "5360",
                1L,
                1L,
                1L,
                true,
                true,
                Instant.now(),
                Instant.now()
        );

        when(unidadAcademicaRepository.findById(escuelaId)).thenReturn(Optional.of(mock(UnidadAcademica.class)));
        when(carreraRepository.existsByUnidadAcademicaIdAndNombre(escuelaId, "Especialización en Docencia")).thenReturn(false);
        when(sedeLocalizacionRepository.findByIds(List.of(sedeUa1Id))).thenReturn(List.of(sedeUa1));
        when(carreraRepository.save(any(Carrera.class))).thenAnswer(i -> i.getArgument(0));

        RegistrarCarreraCommand command = new RegistrarCarreraCommand(
                escuelaId,
                "Especialización en Docencia",
                "ED",
                null,
                ModalidadCarrera.DISTANCIA,
                EstadoCarrera.NUEVA,
                "Especialista en Docencia",
                1,
                "Carrera de posgrado",
                List.of(sedeUa1Id),
                ua1Id,
                6,
                TipoCarrera.ESPECIALIZACION,
                tituloTroncalId,
                "Diplomado Universitario",
                "RM 555/2026",
                2025,
                2026
        );

        Carrera creada = registrarCarreraService.registrar(command);

        assertEquals(ua1Id, creada.getUnidadAcademicaConeauId());
        assertEquals(TipoCarrera.ESPECIALIZACION, creada.getTipoCarrera());
        assertEquals("ESPECIALIZACION", creada.getNivel());
        assertEquals(tituloTroncalId, creada.getTituloTroncalId());
        assertEquals("Diplomado Universitario", creada.getTituloIntermedio());
        assertEquals("RM 555/2026", creada.getNroResolucionMinisterial());
        assertEquals(1, creada.getDuracionAnios());
        assertEquals(6, creada.getDuracionMeses());
        assertEquals(2025, creada.getAnioCreacion());
        assertEquals(2026, creada.getAnioInicio());
        assertEquals(List.of(sedeUa1Id), creada.getSedesIds());
    }

    @Test
    @DisplayName("Fix Round 1: actualizar CONEAU debe limpiar campos opcionales en null y permitir sede de otra UA")
    void debeLimpiarCamposOpcionalesConeauYPermitirSedeDeOtraUaAlActualizar() {
        UUID carreraId = UUID.randomUUID();
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID ua2Id = UUID.randomUUID();
        UUID sedeUa2Id = UUID.randomUUID();
        UUID tituloTroncalId = UUID.randomUUID();

        Carrera existente = Carrera.registrarConeau(
                ua1Id,
                escuelaId,
                "Ingeniería en Sistemas",
                "ISI",
                TipoCarrera.GRADO,
                "Ingeniería",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Ingeniero en Sistemas",
                tituloTroncalId,
                "Analista",
                "RM 100/2020",
                5,
                6,
                2010,
                2011,
                "Desc",
                List.of()
        );

        SedeLocalizacion sedeUa2 = SedeLocalizacion.rehydrate(
                sedeUa2Id,
                UUID.randomUUID(),
                ua2Id,
                "Unidad Académica 2",
                "Sede Anexo",
                "Av. Belgrano",
                "456",
                null,
                "5360",
                1L,
                1L,
                1L,
                true,
                true,
                Instant.now(),
                Instant.now()
        );

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(existente));
        when(sedeLocalizacionRepository.findByIds(List.of(sedeUa2Id))).thenReturn(List.of(sedeUa2));
        when(carreraRepository.save(any(Carrera.class))).thenAnswer(i -> i.getArgument(0));

        ActualizarCarreraCommand command = new ActualizarCarreraCommand(
                carreraId,
                "Ingeniería en Sistemas",
                "ISI",
                "Ingeniería",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Ingeniero en Sistemas",
                5,
                "Desc",
                true,
                List.of(sedeUa2Id),
                null,
                null,
                TipoCarrera.GRADO,
                null,
                null,
                null,
                null,
                null,
                true
        );

        Carrera actualizada = actualizarCarreraService.actualizar(command);

        assertNull(actualizada.getUnidadAcademicaConeauId());
        assertNull(actualizada.getTituloTroncalId());
        assertNull(actualizada.getTituloIntermedio());
        assertNull(actualizada.getNroResolucionMinisterial());
        assertNull(actualizada.getAnioCreacion());
        assertNull(actualizada.getAnioInicio());
        assertEquals(0, actualizada.getDuracionMeses());
        assertEquals(List.of(sedeUa2Id), actualizada.getSedesIds());
    }

    @Test
    @DisplayName("Fix Round 1: actualización legacy (11 args) debe preservar campos CONEAU previos")
    void debePreservarCamposConeauEnActualizacionLegacy() {
        UUID carreraId = UUID.randomUUID();
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID tituloTroncalId = UUID.randomUUID();

        Carrera existente = Carrera.registrarConeau(
                ua1Id,
                escuelaId,
                "Maestría en Sistemas",
                "MSI",
                TipoCarrera.MAESTRIA,
                "Ciencias Aplicadas",
                ModalidadCarrera.DISTANCIA,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Magíster",
                tituloTroncalId,
                "Especialista",
                "RM 777/2024",
                2,
                6,
                2022,
                2023,
                "Desc original",
                List.of()
        );

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(existente));
        when(carreraRepository.save(any(Carrera.class))).thenAnswer(i -> i.getArgument(0));

        ActualizarCarreraCommand legacyCommand = new ActualizarCarreraCommand(
                carreraId,
                "Maestría en Sistemas",
                "MSI",
                "Ciencias Aplicadas",
                ModalidadCarrera.DISTANCIA,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Magíster",
                2,
                "Desc actualizada",
                true,
                List.of()
        );

        Carrera actualizada = actualizarCarreraService.actualizar(legacyCommand);

        assertEquals(ua1Id, actualizada.getUnidadAcademicaConeauId());
        assertEquals(TipoCarrera.MAESTRIA, actualizada.getTipoCarrera());
        assertEquals(tituloTroncalId, actualizada.getTituloTroncalId());
        assertEquals("Especialista", actualizada.getTituloIntermedio());
        assertEquals("RM 777/2024", actualizada.getNroResolucionMinisterial());
        assertEquals(6, actualizada.getDuracionMeses());
        assertEquals(2022, actualizada.getAnioCreacion());
        assertEquals(2023, actualizada.getAnioInicio());
        assertEquals("Desc actualizada", actualizada.getDescripcion());
    }

    @Test
    @DisplayName("Review Focus #1: debe rechazar cambio de UA CONEAU cuando sedesIds es null y la carrera ya tiene una sede de la UA anterior")
    void debeRechazarCambioDeUaCuandoSedesIdsEsNullYSedeExistenteEsDeOtraUa() {
        UUID carreraId = UUID.randomUUID();
        UUID escuelaId = UUID.randomUUID();
        UUID ua1Id = UUID.randomUUID();
        UUID ua2Id = UUID.randomUUID();
        UUID sedeUa1Id = UUID.randomUUID();

        Carrera existente = Carrera.registrarConeau(
                ua1Id,
                escuelaId,
                "Ingeniería Agronómica",
                "IA",
                TipoCarrera.GRADO,
                "Ciencias Agrarias",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Ingeniero Agrónomo",
                null,
                null,
                "RM 300/2020",
                5,
                0,
                2015,
                2016,
                null,
                List.of(sedeUa1Id)
        );

        SedeLocalizacion sedeUa1 = SedeLocalizacion.rehydrate(
                sedeUa1Id,
                UUID.randomUUID(),
                ua1Id,
                "Unidad Académica 1",
                "Sede Central",
                "Av. San Martín",
                "100",
                null,
                "5360",
                1L,
                1L,
                1L,
                true,
                true,
                Instant.now(),
                Instant.now()
        );

        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(existente));
        when(sedeLocalizacionRepository.findByIds(List.of(sedeUa1Id))).thenReturn(List.of(sedeUa1));

        ActualizarCarreraCommand command = new ActualizarCarreraCommand(
                carreraId,
                "Ingeniería Agronómica",
                "IA",
                "Ciencias Agrarias",
                ModalidadCarrera.PRESENCIAL,
                EstadoCarrera.EN_FUNCIONAMIENTO,
                "Ingeniero Agrónomo",
                5,
                null,
                true,
                null,
                ua2Id,
                0,
                TipoCarrera.GRADO,
                null,
                null,
                "RM 300/2020",
                2015,
                2016,
                true
        );

        assertThrows(DomainValidationException.class, () -> actualizarCarreraService.actualizar(command));
        verify(carreraRepository, never()).save(any(Carrera.class));
    }
}
