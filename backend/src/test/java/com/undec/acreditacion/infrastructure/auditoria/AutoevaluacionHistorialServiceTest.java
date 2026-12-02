package com.undec.acreditacion.infrastructure.auditoria;

import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.ProcesoAcreditacion;
import com.undec.acreditacion.domain.entities.Role;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.ProcesoAcreditacionRepositoryPort;
import com.undec.acreditacion.infrastructure.auditoria.dto.AutoevaluacionMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.persistence.AutoevaluacionMovimientoJpaEntity;
import com.undec.acreditacion.infrastructure.auditoria.persistence.SpringDataAutoevaluacionMovimientoRepository;
import com.undec.acreditacion.infrastructure.auditoria.service.AutoevaluacionHistorialService;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AutoevaluacionHistorialServiceTest {

    @Mock private SpringDataAutoevaluacionMovimientoRepository movimientoRepository;
    @Mock private ConvocatoriaEscuelaRepositoryPort convocatoriaEscuelaRepository;
    @Mock private ProcesoAcreditacionRepositoryPort procesoRepository;
    @Mock private CarreraRepositoryPort carreraRepository;
    @Mock private AuthenticatedUserProvider authenticatedUserProvider;

    private AutoevaluacionHistorialService service;

    @BeforeEach
    void setUp() {
        service = new AutoevaluacionHistorialService(
                movimientoRepository,
                convocatoriaEscuelaRepository,
                procesoRepository,
                carreraRepository,
                authenticatedUserProvider
        );
    }

    @Test
    @DisplayName("Registra movimiento de autoevaluación resolviendo convocatoria, carrera y actor")
    void registraMovimientoResolviendoContexto() {
        UUID procId = UUID.randomUUID();
        UUID convId = UUID.randomUUID();
        UUID carreraId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        Convocatoria conv = mock(Convocatoria.class);
        when(conv.getId()).thenReturn(convId);
        when(convocatoriaEscuelaRepository.findByProcesoId(procId)).thenReturn(Optional.of(conv));

        ProcesoAcreditacion proceso = mock(ProcesoAcreditacion.class);
        when(proceso.getCarreraId()).thenReturn(carreraId);
        when(procesoRepository.findById(procId)).thenReturn(Optional.of(proceso));

        User dc = User.rehydrate(userId, "dir.carrera", "dc@undec.edu.ar", "hash", true,
                Set.of(Role.system(UUID.randomUUID(), "DIRECTOR_CARRERA", "Director de Carrera", "Director de Carrera")));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(dc));

        service.registrar(
                procId, "ESTRUCTURA_CURRICULAR", "PROGRAMAS_ANALITICOS", "PROGRAMA_ANALITICO_SUBIDO",
                "PROGRAMA_ANALITICO", UUID.randomUUID(), "Algoritmos I",
                "Programa analítico PDF cargado para Algoritmos I",
                "PENDIENTE", "CARGADO", null, "MANUAL"
        );

        ArgumentCaptor<AutoevaluacionMovimientoJpaEntity> cap = ArgumentCaptor.forClass(AutoevaluacionMovimientoJpaEntity.class);
        verify(movimientoRepository).save(cap.capture());
        AutoevaluacionMovimientoJpaEntity saved = cap.getValue();
        assertEquals(convId, saved.getConvocatoriaId());
        assertEquals(procId, saved.getProcesoId());
        assertEquals(carreraId, saved.getCarreraId());
        assertEquals("ESTRUCTURA_CURRICULAR", saved.getDimension());
        assertEquals("MANUAL", saved.getOrigenCambio());
        assertEquals("dir.carrera", saved.getUsuarioNombre());
        assertEquals("DIRECTOR_CARRERA", saved.getUsuarioRol());
    }

    @Test
    @DisplayName("Filtra historial de proceso por dimensión, origen y búsqueda textual")
    void filtraHistorialPorDimensionOrigenYTexto() {
        UUID procId = UUID.randomUUID();
        when(procesoRepository.findById(procId)).thenReturn(Optional.empty());

        AutoevaluacionMovimientoJpaEntity m1 = new AutoevaluacionMovimientoJpaEntity();
        m1.setId(UUID.randomUUID());
        m1.setProcesoId(procId);
        m1.setDimension("INFRAESTRUCTURA");
        m1.setSubseccion("HIGIENE_SEGURIDAD");
        m1.setTipoEvento("GT003_VERIFICADA_Y_REMITIDA");
        m1.setResumen("Guía GT-003 verificada y remitida");
        m1.setOrigenCambio("MANUAL");
        m1.setUsuarioNombre("hys.undec");
        m1.setCreadoEn(Instant.now());

        AutoevaluacionMovimientoJpaEntity m2 = new AutoevaluacionMovimientoJpaEntity();
        m2.setId(UUID.randomUUID());
        m2.setProcesoId(procId);
        m2.setDimension("CUERPO_ACADEMICO");
        m2.setTipoEvento("SINCRONIZACION_DATOS_CENTRALES");
        m2.setResumen("Sincronización desde Datos Centrales");
        m2.setOrigenCambio("SINCRONIZACION");
        m2.setUsuarioNombre("admin.aea");
        m2.setCreadoEn(Instant.now());

        when(movimientoRepository.findByProcesoIdOrderByCreadoEnDesc(procId)).thenReturn(List.of(m1, m2));

        List<AutoevaluacionMovimientoDto> filtrados = service.listarPorProceso(procId, "INFRAESTRUCTURA", "MANUAL", "gt-003");
        assertEquals(1, filtrados.size());
        assertEquals("GT003_VERIFICADA_Y_REMITIDA", filtrados.get(0).tipoEvento());
    }

    @Test
    @DisplayName("Bloquea consulta de historial si usuario de otra Unidad Académica intenta acceder")
    void bloqueaAccesoOtraUnidadAcademica() {
        UUID procId = UUID.randomUUID();
        UUID carreraId = UUID.randomUUID();
        UUID uaA = UUID.randomUUID();
        UUID uaB = UUID.randomUUID();

        ProcesoAcreditacion proceso = mock(ProcesoAcreditacion.class);
        when(proceso.getCarreraId()).thenReturn(carreraId);
        when(procesoRepository.findById(procId)).thenReturn(Optional.of(proceso));

        Carrera carrera = mock(Carrera.class);
        when(carrera.getUnidadAcademicaId()).thenReturn(uaA);
        when(carreraRepository.findById(carreraId)).thenReturn(Optional.of(carrera));

        User otraUa = User.rehydrate(UUID.randomUUID(), "dir.otra", "otra@undec.edu.ar", "hash", true, false, uaB,
                Set.of(Role.system(UUID.randomUUID(), "DIRECTOR_CARRERA", "Director de Carrera", "Director de Carrera")));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(otraUa));

        assertThrows(ResponseStatusException.class, () -> service.listarPorProceso(procId, null, null, null));
    }
}
