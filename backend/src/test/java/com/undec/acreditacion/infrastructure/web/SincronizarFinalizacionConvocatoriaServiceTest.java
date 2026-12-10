package com.undec.acreditacion.infrastructure.web;

import com.undec.acreditacion.domain.entities.ActividadPlanTrabajo;
import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.ConvocatoriaCarrera;
import com.undec.acreditacion.domain.entities.EstadoActividad;
import com.undec.acreditacion.domain.entities.EstadoConvocatoria;
import com.undec.acreditacion.domain.entities.PlanTrabajo;
import com.undec.acreditacion.domain.entities.TipoPlanTrabajo;
import com.undec.acreditacion.domain.entities.TipoProcesoAcreditacion;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.PlanTrabajoRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SincronizarFinalizacionConvocatoriaServiceTest {

    @Mock
    private ConvocatoriaEscuelaRepositoryPort convocatoriaRepository;
    @Mock
    private PlanTrabajoRepositoryPort planTrabajoRepository;

    private SincronizarFinalizacionConvocatoriaService service;

    @BeforeEach
    void setUp() {
        service = new SincronizarFinalizacionConvocatoriaService(convocatoriaRepository, planTrabajoRepository);
    }

    @Test
    @DisplayName("Finaliza automáticamente la convocatoria cuando todas las carreras confirmadas llegan al 100%")
    void finalizaAutomaticamenteAl100PorCiento() {
        UUID procesoId = UUID.randomUUID();
        UUID carreraId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        ConvocatoriaCarrera cc = ConvocatoriaCarrera.crear(UUID.randomUUID(), carreraId, true, true);
        Convocatoria conv = Convocatoria.crear(
                UUID.randomUUID(), "CONV-2026-01", "Convocatoria Test",
                TipoProcesoAcreditacion.EN_FUNCIONAMIENTO, "RES-01",
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 12, 1),
                null, userId, List.of(cc)
        );
        conv.confirmarPorDirectorEscuela(List.of(carreraId), userId);
        cc.vincularProceso(procesoId);

        PlanTrabajo plan = PlanTrabajo.inicializar(procesoId, "PT-001", TipoPlanTrabajo.PT_001_ACREDITACION);
        plan.getActividades().forEach(a -> a.marcarCompletadaAutomatica("Completada"));

        when(convocatoriaRepository.findByProcesoId(procesoId)).thenReturn(Optional.of(conv));
        when(planTrabajoRepository.findByProcesoId(procesoId)).thenReturn(Optional.of(plan));
        when(convocatoriaRepository.save(any(Convocatoria.class))).thenAnswer(inv -> inv.getArgument(0));

        boolean finalizada = service.verificarYFinalizarPorProceso(procesoId);

        assertTrue(finalizada);
        assertEquals(EstadoConvocatoria.FINALIZADA, conv.getEstado());
        verify(convocatoriaRepository).save(conv);
    }

    @Test
    @DisplayName("No finaliza la convocatoria si alguna actividad sigue pendiente")
    void noFinalizaSiHayActividadesPendientes() {
        UUID procesoId = UUID.randomUUID();
        UUID carreraId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        ConvocatoriaCarrera cc = ConvocatoriaCarrera.crear(UUID.randomUUID(), carreraId, true, true);
        Convocatoria conv = Convocatoria.crear(
                UUID.randomUUID(), "CONV-2026-02", "Convocatoria Parcial",
                TipoProcesoAcreditacion.EN_FUNCIONAMIENTO, "RES-02",
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 12, 1),
                null, userId, List.of(cc)
        );
        conv.confirmarPorDirectorEscuela(List.of(carreraId), userId);
        cc.vincularProceso(procesoId);

        PlanTrabajo plan = PlanTrabajo.inicializar(procesoId, "PT-002", TipoPlanTrabajo.PT_001_ACREDITACION);
        assertTrue(plan.getActividades().stream().anyMatch(a -> a.getEstado() == EstadoActividad.PENDIENTE));

        when(convocatoriaRepository.findByProcesoId(procesoId)).thenReturn(Optional.of(conv));
        when(planTrabajoRepository.findByProcesoId(procesoId)).thenReturn(Optional.of(plan));

        boolean finalizada = service.verificarYFinalizarPorProceso(procesoId);

        assertFalse(finalizada);
        assertEquals(EstadoConvocatoria.CONFIRMADA_DIRECTOR_ESCUELA, conv.getEstado());
        verify(convocatoriaRepository, never()).save(any());
    }

    @Test
    @DisplayName("cancelar() aplica soft delete a CANCELADA y rechaza cancelar dos veces o finalizar una cancelada")
    void cancelarSoftDeleteYProtecciones() {
        UUID carreraId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        Convocatoria conv = Convocatoria.crear(
                UUID.randomUUID(), "CONV-2026-03", "Convocatoria Cancelable",
                TipoProcesoAcreditacion.EN_FUNCIONAMIENTO, "RES-03",
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 12, 1),
                null, userId, List.of(ConvocatoriaCarrera.crear(UUID.randomUUID(), carreraId, true, true))
        );

        conv.cancelar();
        assertEquals(EstadoConvocatoria.CANCELADA, conv.getEstado());
        assertThrows(DomainValidationException.class, conv::cancelar);
        assertThrows(DomainValidationException.class, conv::finalizar);
    }
}
