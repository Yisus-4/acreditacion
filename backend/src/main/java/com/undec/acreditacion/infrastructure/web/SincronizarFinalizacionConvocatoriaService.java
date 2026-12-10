package com.undec.acreditacion.infrastructure.web;

import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.ConvocatoriaCarrera;
import com.undec.acreditacion.domain.entities.EstadoActividad;
import com.undec.acreditacion.domain.entities.EstadoConvocatoria;
import com.undec.acreditacion.domain.entities.PlanTrabajo;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.PlanTrabajoRepositoryPort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Sincroniza el cierre automático de una Convocatoria cuando todas sus carreras
 * confirmadas alcanzan el 100% de actividades completadas en su Plan de Trabajo.
 */
@Service
public class SincronizarFinalizacionConvocatoriaService {

    private final ConvocatoriaEscuelaRepositoryPort convocatoriaRepository;
    private final PlanTrabajoRepositoryPort planTrabajoRepository;

    public SincronizarFinalizacionConvocatoriaService(
            ConvocatoriaEscuelaRepositoryPort convocatoriaRepository,
            PlanTrabajoRepositoryPort planTrabajoRepository
    ) {
        this.convocatoriaRepository = convocatoriaRepository;
        this.planTrabajoRepository = planTrabajoRepository;
    }

    @Transactional
    public boolean verificarYFinalizarPorProceso(UUID procesoId) {
        if (procesoId == null) {
            return false;
        }
        Optional<Convocatoria> convOpt = convocatoriaRepository.findByProcesoId(procesoId);
        if (convOpt.isEmpty()) {
            return false;
        }
        return verificarYFinalizar(convOpt.get());
    }

    @Transactional
    public boolean verificarYFinalizarPorPlan(UUID planTrabajoId) {
        if (planTrabajoId == null) {
            return false;
        }
        return planTrabajoRepository.findById(planTrabajoId)
                .map(PlanTrabajo::getProcesoId)
                .map(this::verificarYFinalizarPorProceso)
                .orElse(false);
    }

    @Transactional
    public boolean verificarYFinalizar(Convocatoria convocatoria) {
        if (convocatoria == null
                || convocatoria.getEstado() == EstadoConvocatoria.FINALIZADA
                || convocatoria.getEstado() == EstadoConvocatoria.CANCELADA) {
            return false;
        }

        List<ConvocatoriaCarrera> carrerasConfirmadas = convocatoria.getCarreras().stream()
                .filter(c -> c.isSeleccionadaPorDe() && c.getProcesoId() != null)
                .toList();

        if (carrerasConfirmadas.isEmpty()) {
            return false;
        }

        for (ConvocatoriaCarrera cc : carrerasConfirmadas) {
            Optional<PlanTrabajo> planOpt = planTrabajoRepository.findByProcesoId(cc.getProcesoId());
            if (planOpt.isEmpty()) {
                return false;
            }
            PlanTrabajo plan = planOpt.get();
            if (plan.getActividades() == null || plan.getActividades().isEmpty()) {
                return false;
            }
            boolean todasCompletadas = plan.getActividades().stream()
                    .allMatch(a -> a.getEstado() == EstadoActividad.COMPLETADA);
            if (!todasCompletadas) {
                return false;
            }
        }

        convocatoria.finalizar();
        convocatoriaRepository.save(convocatoria);
        return true;
    }
}
