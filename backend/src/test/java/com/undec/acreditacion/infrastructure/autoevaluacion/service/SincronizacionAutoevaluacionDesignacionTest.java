package com.undec.acreditacion.infrastructure.autoevaluacion.service;

import com.undec.acreditacion.application.ports.ModoClonacion;
import com.undec.acreditacion.application.ports.ResultadoSincronizacionDto;
import com.undec.acreditacion.application.ports.SeccionClonacion;
import com.undec.acreditacion.domain.entities.EstadoDictadoActividad;
import com.undec.acreditacion.domain.entities.EstadoItemDesignacion;
import com.undec.acreditacion.domain.entities.EstadoSolicitudDesignacion;
import com.undec.acreditacion.domain.entities.ModalidadParticipacionDocente;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.*;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.CuerpoAcademicoMaestroJpaEntity;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.SpringDataCuerpoAcademicoMaestroRepository;
import com.undec.acreditacion.infrastructure.designacion.persistence.*;
import com.undec.acreditacion.infrastructure.persistence.postgres.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SincronizacionAutoevaluacionDesignacionTest {

    @Mock private SpringDataProcesoAcreditacionRepository procesoRepository;
    @Mock private SpringDataConvocatoriaRepository convocatoriaRepository;
    @Mock private SpringDataConvocatoriaCarreraPlanRepository convocatoriaCarreraPlanRepository;
    @Mock private SpringDataPlanEstudioFt001Repository planEstudioRepository;
    @Mock private SpringDataActividadCurricularPlanRepository actividadRepository;
    @Mock private SpringDataCuerpoAcademicoMaestroRepository cuerpoAcademicoMaestroRepository;
    @Mock private SpringDataProcesoCuerpoAcademicoRepository procesoDocenteRepository;
    @Mock private SpringDataProcesoCuerpoAcademicoActividadRepository procesoDocenteActividadRepository;
    @Mock private SpringDataInmuebleRepository inmuebleRepository;
    @Mock private SpringDataEspacioFisicoRepository espacioFisicoRepository;
    @Mock private SpringDataEspacioFisicoActividadCurricularRepository espacioActividadRepository;
    @Mock private SpringDataAmbitoPracticaRepository ambitoPracticaRepository;
    @Mock private SpringDataAutoevaluacionCarreraAmbitoRepository autoevaluacionAmbitoRepository;
    @Mock private SpringDataPeriodoAcademicoRepository periodoAcademicoRepository;
    @Mock private SpringDataSolicitudAsignacionCurricularRepository solicitudAsignacionRepository;

    @Test
    void sincronizarCuerpoAcademico_usaSolicitudesDeDesignacionDelPeriodoActualCuandoExisten() {
        SincronizacionAutoevaluacionService service = new SincronizacionAutoevaluacionService(
                procesoRepository, convocatoriaRepository, convocatoriaCarreraPlanRepository,
                planEstudioRepository, actividadRepository, cuerpoAcademicoMaestroRepository,
                procesoDocenteRepository, procesoDocenteActividadRepository, inmuebleRepository,
                espacioFisicoRepository, espacioActividadRepository, ambitoPracticaRepository,
                autoevaluacionAmbitoRepository, null,
                periodoAcademicoRepository, solicitudAsignacionRepository
        );

        UUID procesoId = UUID.randomUUID();
        UUID carreraId = UUID.randomUUID();
        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(carreraId);
        carrera.setNombre("Ingeniería en Agrimensura");

        ProcesoAcreditacionJpaEntity proceso = new ProcesoAcreditacionJpaEntity();
        proceso.setId(procesoId);
        proceso.setCarreraId(carreraId);

        PlanEstudioFt001JpaEntity planMaster = new PlanEstudioFt001JpaEntity();
        planMaster.setId(UUID.randomUUID());
        planMaster.setCarrera(carrera);
        planMaster.setNombrePlan("AGRI-01");

        PlanEstudioFt001JpaEntity planClon = new PlanEstudioFt001JpaEntity();
        planClon.setId(UUID.randomUUID());
        planClon.setOrigenMaestroId(planMaster.getId());
        planClon.setCarrera(carrera);

        ActividadCurricularPlanJpaEntity actMaster = new ActividadCurricularPlanJpaEntity();
        actMaster.setId(UUID.randomUUID());
        actMaster.setPlanEstudio(planMaster);
        actMaster.setNombre("Álgebra I");
        actMaster.setEstadoDictado(EstadoDictadoActividad.ACTIVA);

        ActividadCurricularPlanJpaEntity actClon = new ActividadCurricularPlanJpaEntity();
        actClon.setId(UUID.randomUUID());
        actClon.setPlanEstudio(planClon);
        actClon.setOrigenMaestroId(actMaster.getId());
        actClon.setNombre("Álgebra I");

        PeriodoAcademicoJpaEntity periodoActual = new PeriodoAcademicoJpaEntity();
        periodoActual.setId(UUID.randomUUID());
        periodoActual.setCodigo("2026");
        periodoActual.setAnio(2026);
        periodoActual.setEsActual(true);
        periodoActual.setActivo(true);

        SolicitudDesignacionJpaEntity sol = new SolicitudDesignacionJpaEntity();
        sol.setId(UUID.randomUUID());
        sol.setPeriodoAcademico(periodoActual);
        sol.setEstado(EstadoSolicitudDesignacion.APROBADA);

        CuerpoAcademicoMaestroJpaEntity doc = new CuerpoAcademicoMaestroJpaEntity();
        doc.setId(UUID.randomUUID());
        doc.setDni("30111222");
        doc.setApellido("Claramonte");
        doc.setNombre("Amadeo");
        doc.setActivo(true);

        CargoDocenteJpaEntity cargo = new CargoDocenteJpaEntity();
        cargo.setCodigo("ADJUNTO");
        cargo.setNombre("Profesor Adjunto");
        DedicacionDocenteJpaEntity ded = new DedicacionDocenteJpaEntity();
        ded.setCodigo("EXCLUSIVA");
        ded.setNombre("Exclusiva");
        ded.setHorasSemanales(40);
        TipoDesignacionDocenteJpaEntity tipo = new TipoDesignacionDocenteJpaEntity();
        tipo.setCodigo("REGULAR_RENTADO");
        tipo.setNombre("Regular Rentado");

        SolicitudDocenteDesignacionJpaEntity desig = new SolicitudDocenteDesignacionJpaEntity();
        desig.setId(UUID.randomUUID());
        desig.setSolicitud(sol);
        desig.setDocente(doc);
        desig.setCargoDocente(cargo);
        desig.setDedicacionDocente(ded);
        desig.setTipoDesignacion(tipo);
        desig.setHorasDedicacion(40);
        desig.setEstadoItem(EstadoItemDesignacion.NUEVO);

        SolicitudAsignacionCurricularJpaEntity asig = new SolicitudAsignacionCurricularJpaEntity();
        asig.setId(UUID.randomUUID());
        asig.setDesignacion(desig);
        asig.setCarrera(carrera);
        asig.setPlanEstudio(planMaster);
        asig.setActividadCurricular(actMaster);
        asig.setModalidadParticipacion(ModalidadParticipacionDocente.DESARROLLO_CLASES);
        asig.setHorasAsignadas(6);

        when(procesoRepository.findById(procesoId)).thenReturn(Optional.of(proceso));
        when(planEstudioRepository.findByProcesoIdAndActivoTrue(procesoId)).thenReturn(List.of(planClon));
        when(actividadRepository.findByPlanEstudioIdOrderByNumeroOrdenAsc(planClon.getId())).thenReturn(List.of(actClon));
        when(periodoAcademicoRepository.findFirstByEsActualTrue()).thenReturn(Optional.of(periodoActual));
        when(solicitudAsignacionRepository.findVigentesByCarreraIdAndPeriodoId(carreraId, periodoActual.getId()))
                .thenReturn(List.of(asig));
        when(procesoDocenteRepository.findByProcesoIdAndOrigenMaestroId(procesoId, doc.getId())).thenReturn(Optional.empty());
        when(procesoDocenteRepository.save(any())).thenAnswer(inv -> {
            ProcesoCuerpoAcademicoJpaEntity p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });
        when(procesoDocenteActividadRepository.findByProcesoIdAndDocenteIdAndPlanEstudioIdAndActividadCurricularId(
                eq(procesoId), any(), eq(planClon.getId()), eq(actClon.getId()))).thenReturn(Optional.empty());
        when(procesoDocenteActividadRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ResultadoSincronizacionDto res = service.copiarDatosCentrales(
                procesoId, ModoClonacion.INICIALIZAR_O_AGREGAR_FALTANTES, Set.of(SeccionClonacion.CUERPO_ACADEMICO));

        assertEquals(1, res.docentesClonados());
        assertEquals(1, res.asignacionesDocentesClonadas());
        verify(cuerpoAcademicoMaestroRepository, never()).findByCarreraId(any());
    }
}
