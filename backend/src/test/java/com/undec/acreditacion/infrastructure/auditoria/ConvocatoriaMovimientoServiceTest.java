package com.undec.acreditacion.infrastructure.auditoria;

import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.Role;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.ProcesoAcreditacionRepositoryPort;
import com.undec.acreditacion.infrastructure.auditoria.dto.ConvocatoriaMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.persistence.ConvocatoriaMovimientoJpaEntity;
import com.undec.acreditacion.infrastructure.auditoria.persistence.SpringDataConvocatoriaMovimientoRepository;
import com.undec.acreditacion.infrastructure.auditoria.service.ConvocatoriaMovimientoService;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConvocatoriaMovimientoServiceTest {

    @Mock private SpringDataConvocatoriaMovimientoRepository movimientoRepository;
    @Mock private ConvocatoriaEscuelaRepositoryPort convocatoriaEscuelaRepository;
    @Mock private ProcesoAcreditacionRepositoryPort procesoRepository;
    @Mock private CarreraRepositoryPort carreraRepository;
    @Mock private AuthenticatedUserProvider authenticatedUserProvider;

    private ConvocatoriaMovimientoService service;

    @BeforeEach
    void setUp() {
        service = new ConvocatoriaMovimientoService(
                movimientoRepository,
                convocatoriaEscuelaRepository,
                procesoRepository,
                carreraRepository,
                authenticatedUserProvider
        );
    }

    @Test
    @DisplayName("Registra movimiento resolviendo convocatoriaId y actor autenticado automáticamente")
    void registraMovimientoResolviendoConvocatoriaYActor() {
        UUID convId = UUID.randomUUID();
        UUID procId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        Convocatoria conv = mock(Convocatoria.class);
        when(conv.getId()).thenReturn(convId);
        when(convocatoriaEscuelaRepository.findByProcesoId(procId)).thenReturn(Optional.of(conv));

        User aea = User.rehydrate(userId, "admin.aea", "aea@undec.edu.ar", "hash", true,
                Set.of(Role.system(UUID.randomUUID(), "AEA", "AEA", "Área de Evaluación y Acreditación")));
        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(aea));

        service.registrar(null, procId, null, "NORMATIVA", "SOLICITUD_NORMATIVA", UUID.randomUUID(),
                "NORMATIVA_OBSERVADA", "Normativa observada por AEA", "ENVIADA_A_REVISION", "OBSERVADA",
                "Falta firma rectoral", null);

        ArgumentCaptor<ConvocatoriaMovimientoJpaEntity> cap = ArgumentCaptor.forClass(ConvocatoriaMovimientoJpaEntity.class);
        verify(movimientoRepository).save(cap.capture());
        ConvocatoriaMovimientoJpaEntity saved = cap.getValue();
        assertEquals(convId, saved.getConvocatoriaId());
        assertEquals(procId, saved.getProcesoId());
        assertEquals("admin.aea", saved.getUsuarioNombre());
        assertEquals("AEA", saved.getUsuarioRol());
        assertEquals("NORMATIVA_OBSERVADA", saved.getTipoEvento());
        assertEquals("Falta firma rectoral", saved.getMotivo());
    }

    @Test
    @DisplayName("Filtra movimientos por etapa y búsqueda de texto")
    void filtraMovimientosPorEtapaYTexto() {
        UUID procId = UUID.randomUUID();
        when(convocatoriaEscuelaRepository.findById(procId)).thenReturn(Optional.empty());
        when(procesoRepository.findById(procId)).thenReturn(Optional.empty());

        ConvocatoriaMovimientoJpaEntity m1 = new ConvocatoriaMovimientoJpaEntity();
        m1.setId(UUID.randomUUID());
        m1.setProcesoId(procId);
        m1.setEtapa("NORMATIVA");
        m1.setEntidadTipo("SOLICITUD_NORMATIVA");
        m1.setTipoEvento("NORMATIVA_APROBADA");
        m1.setResumen("Normativa aprobada por AEA");
        m1.setUsuarioNombre("Admin");
        m1.setOcurridoEn(Instant.now());

        ConvocatoriaMovimientoJpaEntity m2 = new ConvocatoriaMovimientoJpaEntity();
        m2.setId(UUID.randomUUID());
        m2.setProcesoId(procId);
        m2.setEtapa("PLAN_TRABAJO");
        m2.setEntidadTipo("PLAN_TRABAJO");
        m2.setTipoEvento("RG001_ENVIADO");
        m2.setResumen("RG-001 enviado");
        m2.setUsuarioNombre("Director");
        m2.setOcurridoEn(Instant.now());

        when(movimientoRepository.findByProcesoIdOrderByOcurridoEnDesc(procId)).thenReturn(List.of(m1, m2));

        List<ConvocatoriaMovimientoDto> result = service.listarPorConvocatoriaOProceso(procId, "NORMATIVA", null, "aprobada");
        assertEquals(1, result.size());
        assertEquals("NORMATIVA_APROBADA", result.get(0).tipoEvento());
    }
}
