package com.undec.acreditacion.infrastructure.designacion;

import com.undec.acreditacion.domain.entities.*;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataActividadCurricularPlanRepository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataPlanEstudioFt001Repository;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.CuerpoAcademicoMaestroJpaEntity;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.SpringDataCuerpoAcademicoMaestroRepository;
import com.undec.acreditacion.infrastructure.designacion.dto.HistorialDocenteDesignacionDto;
import com.undec.acreditacion.infrastructure.designacion.persistence.*;
import com.undec.acreditacion.infrastructure.designacion.service.SolicitudDesignacionService;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCarreraRepository;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HistorialDocenteDesignacionServiceTest {

    @Mock private SpringDataSolicitudDesignacionRepository solicitudRepository;
    @Mock private SpringDataSolicitudDocenteDesignacionRepository designacionRepository;
    @Mock private SpringDataSolicitudAsignacionCurricularRepository asignacionRepository;
    @Mock private SpringDataSolicitudDesignacionCambioRepository cambioRepository;
    @Mock private SpringDataDepartamentoAcademicoRepository departamentoRepository;
    @Mock private SpringDataPeriodoAcademicoRepository periodoRepository;
    @Mock private SpringDataCargoDocenteRepository cargoRepository;
    @Mock private SpringDataDedicacionDocenteRepository dedicacionRepository;
    @Mock private SpringDataTipoDesignacionDocenteRepository tipoDesignacionRepository;
    @Mock private SpringDataCuerpoAcademicoMaestroRepository docenteRepository;
    @Mock private SpringDataCarreraRepository carreraRepository;
    @Mock private SpringDataPlanEstudioFt001Repository planRepository;
    @Mock private SpringDataActividadCurricularPlanRepository actividadRepository;
    @Mock private AuthenticatedUserProvider authenticatedUserProvider;

    private SolicitudDesignacionService service;
    private DepartamentoAcademicoJpaEntity deptoCyT;
    private DepartamentoAcademicoJpaEntity deptoSociales;
    private CuerpoAcademicoMaestroJpaEntity docente;

    @BeforeEach
    void setUp() {
        service = new SolicitudDesignacionService(
                solicitudRepository, designacionRepository, asignacionRepository,
                departamentoRepository, periodoRepository, cargoRepository,
                dedicacionRepository, tipoDesignacionRepository, docenteRepository,
                carreraRepository, planRepository, actividadRepository,
                authenticatedUserProvider, cambioRepository
        );

        deptoCyT = new DepartamentoAcademicoJpaEntity();
        deptoCyT.setId(UUID.randomUUID());
        deptoCyT.setCodigo("CYT");
        deptoCyT.setDenominacion("Ciencias Básicas y Tecnológicas");

        deptoSociales = new DepartamentoAcademicoJpaEntity();
        deptoSociales.setId(UUID.randomUUID());
        deptoSociales.setCodigo("SOC");
        deptoSociales.setDenominacion("Ciencias Sociales");

        docente = new CuerpoAcademicoMaestroJpaEntity();
        docente.setId(UUID.randomUUID());
        docente.setDni("30111222");
        docente.setLegajo("LEG-100");
        docente.setApellido("Claramonte");
        docente.setNombre("Amadeo");
        docente.setDepartamentoAcademico(deptoCyT);
    }

    @Test
    void obtenerHistorialDocente_devuelveDesignacionesMultiPeriodoCon6ActividadesYAsignaturas() {
        PeriodoAcademicoJpaEntity p2026 = new PeriodoAcademicoJpaEntity();
        p2026.setId(UUID.randomUUID());
        p2026.setCodigo("2026");
        p2026.setDenominacion("Ciclo Lectivo 2026");
        p2026.setAnio(2026);

        SolicitudDesignacionJpaEntity sol2026 = new SolicitudDesignacionJpaEntity();
        sol2026.setId(UUID.randomUUID());
        sol2026.setDepartamentoAcademico(deptoCyT);
        sol2026.setPeriodoAcademico(p2026);
        sol2026.setTipoSolicitud(TipoSolicitudDesignacion.ANUAL);
        sol2026.setEstado(EstadoSolicitudDesignacion.APROBADA);

        CargoDocenteJpaEntity cargo = new CargoDocenteJpaEntity();
        cargo.setId(UUID.randomUUID());
        cargo.setCodigo("ADJUNTO");
        cargo.setNombre("Profesor Adjunto");

        DedicacionDocenteJpaEntity ded = new DedicacionDocenteJpaEntity();
        ded.setId(UUID.randomUUID());
        ded.setCodigo("EXCLUSIVA");
        ded.setNombre("Exclusiva");
        ded.setHorasSemanales(40);

        TipoDesignacionDocenteJpaEntity tipo = new TipoDesignacionDocenteJpaEntity();
        tipo.setId(UUID.randomUUID());
        tipo.setCodigo("REGULAR");
        tipo.setNombre("Regular Rentado");

        SolicitudDocenteDesignacionJpaEntity d2026 = new SolicitudDocenteDesignacionJpaEntity();
        d2026.setId(UUID.randomUUID());
        d2026.setSolicitud(sol2026);
        d2026.setDocente(docente);
        d2026.setCargoDocente(cargo);
        d2026.setDedicacionDocente(ded);
        d2026.setTipoDesignacion(tipo);
        d2026.setHorasDedicacion(40);
        d2026.setHorasClases(16);
        d2026.setHorasInvestigacion(14);
        d2026.setHorasExtension(4);
        d2026.setHorasGestion(6);
        d2026.setEstadoItem(EstadoItemDesignacion.NUEVO);

        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(UUID.randomUUID());
        carrera.setNombre("Ingeniería en Agrimensura");
        carrera.setSigla("AGRI");

        PlanEstudioFt001JpaEntity plan = new PlanEstudioFt001JpaEntity();
        plan.setId(UUID.randomUUID());
        plan.setCarrera(carrera);
        plan.setNombrePlan("AGRI-01");
        plan.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);

        ActividadCurricularPlanJpaEntity act = new ActividadCurricularPlanJpaEntity();
        act.setId(UUID.randomUUID());
        act.setPlanEstudio(plan);
        act.setNombre("Álgebra I");
        act.setEstadoDictado(EstadoDictadoActividad.ACTIVA);

        SolicitudAsignacionCurricularJpaEntity asig = new SolicitudAsignacionCurricularJpaEntity();
        asig.setId(UUID.randomUUID());
        asig.setDesignacion(d2026);
        asig.setCarrera(carrera);
        asig.setPlanEstudio(plan);
        asig.setActividadCurricular(act);
        asig.setModalidadParticipacion(ModalidadParticipacionDocente.DESARROLLO_CLASES);
        asig.setHorasAsignadas(4);

        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.empty());
        when(docenteRepository.findById(docente.getId())).thenReturn(Optional.of(docente));
        when(designacionRepository.findByDocenteIdOrderByPeriodoDesc(docente.getId())).thenReturn(List.of(d2026));
        when(asignacionRepository.findByDesignacionIdInOrderByCreadoEnAsc(List.of(d2026.getId()))).thenReturn(List.of(asig));

        List<HistorialDocenteDesignacionDto> historial = service.obtenerHistorialDocente(docente.getId());

        assertEquals(1, historial.size());
        HistorialDocenteDesignacionDto h = historial.get(0);
        assertEquals(2026, h.periodoAnio());
        assertEquals(EstadoSolicitudDesignacion.APROBADA, h.estadoSolicitud());
        assertEquals(40, h.horasDedicacion());
        assertEquals(40, h.totalHorasDistribuidas());
        assertEquals(1, h.asignaciones().size());
        assertEquals(ModalidadParticipacionDocente.DESARROLLO_CLASES, h.asignaciones().get(0).modalidadParticipacion());
    }

    @Test
    void directorDepartamento_noPuedeConsultarHistorialDeDocenteDeOtroDepartamento() {
        User directorSociales = User.rehydrate(
                UUID.randomUUID(), "dir.soc", "dir.soc@undec.edu.ar", "hash", true, false,
                null, deptoSociales.getId(),
                Set.of(Role.system(UUID.randomUUID(), CodigosRol.DIRECTOR_DEPARTAMENTO, "Director Dpto", "Desc"))
        );

        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.of(directorSociales));
        when(docenteRepository.findById(docente.getId())).thenReturn(Optional.of(docente));

        assertThrows(DomainValidationException.class, () -> service.obtenerHistorialDocente(docente.getId()));
    }
}
