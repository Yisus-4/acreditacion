package com.undec.acreditacion.infrastructure.designacion;

import com.undec.acreditacion.domain.entities.*;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.CuerpoAcademicoMaestroJpaEntity;
import com.undec.acreditacion.infrastructure.designacion.dto.ComparacionPeriodosDesignacionDto;
import com.undec.acreditacion.infrastructure.designacion.dto.ReporteDesignacionConsultaDto;
import com.undec.acreditacion.infrastructure.designacion.persistence.*;
import com.undec.acreditacion.infrastructure.designacion.service.ReportesDesignacionService;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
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
class ReportesDesignacionServiceTest {

    @Mock private SpringDataSolicitudDesignacionRepository solicitudRepository;
    @Mock private SpringDataSolicitudDocenteDesignacionRepository designacionRepository;
    @Mock private SpringDataSolicitudAsignacionCurricularRepository asignacionRepository;
    @Mock private SpringDataPeriodoAcademicoRepository periodoRepository;
    @Mock private AuthenticatedUserProvider authenticatedUserProvider;

    private ReportesDesignacionService service;
    private DepartamentoAcademicoJpaEntity deptoCyT;
    private PeriodoAcademicoJpaEntity p2025;
    private PeriodoAcademicoJpaEntity p2026;
    private CargoDocenteJpaEntity cargoAdjunto;
    private DedicacionDocenteJpaEntity ded20;
    private DedicacionDocenteJpaEntity ded40;
    private TipoDesignacionDocenteJpaEntity tipoRegular;

    @BeforeEach
    void setUp() {
        service = new ReportesDesignacionService(
                solicitudRepository, designacionRepository, asignacionRepository,
                periodoRepository, authenticatedUserProvider
        );

        deptoCyT = new DepartamentoAcademicoJpaEntity();
        deptoCyT.setId(UUID.randomUUID());
        deptoCyT.setCodigo("CBASICAS");
        deptoCyT.setDenominacion("Ciencias Básicas");

        p2025 = new PeriodoAcademicoJpaEntity();
        p2025.setId(UUID.randomUUID());
        p2025.setCodigo("2025");
        p2025.setDenominacion("Ciclo 2025");
        p2025.setAnio(2025);

        p2026 = new PeriodoAcademicoJpaEntity();
        p2026.setId(UUID.randomUUID());
        p2026.setCodigo("2026");
        p2026.setDenominacion("Ciclo 2026");
        p2026.setAnio(2026);

        cargoAdjunto = new CargoDocenteJpaEntity();
        cargoAdjunto.setId(UUID.randomUUID());
        cargoAdjunto.setCodigo("ADJUNTO");
        cargoAdjunto.setNombre("Profesor Adjunto");

        ded20 = new DedicacionDocenteJpaEntity();
        ded20.setId(UUID.randomUUID());
        ded20.setCodigo("PARCIAL");
        ded20.setNombre("Parcial");
        ded20.setHorasSemanales(20);

        ded40 = new DedicacionDocenteJpaEntity();
        ded40.setId(UUID.randomUUID());
        ded40.setCodigo("EXCLUSIVA");
        ded40.setNombre("Exclusiva");
        ded40.setHorasSemanales(40);

        tipoRegular = new TipoDesignacionDocenteJpaEntity();
        tipoRegular.setId(UUID.randomUUID());
        tipoRegular.setCodigo("REGULAR");
        tipoRegular.setNombre("Regular Rentado");
    }

    @Test
    void consultarReporte_agrega6ActividadesCargosDedicacionesYModalidades() {
        SolicitudDesignacionJpaEntity sol2026 = sol(deptoCyT, p2026);
        CuerpoAcademicoMaestroJpaEntity doc1 = doc("30111222", "Gómez", "Ana");
        SolicitudDocenteDesignacionJpaEntity d1 = desig(sol2026, doc1, ded40, 16, 12, 4, 4, 2, 2);

        CarreraJpaEntity carrera = new CarreraJpaEntity();
        carrera.setId(UUID.randomUUID());
        carrera.setNombre("Ing. Agrimensura");
        carrera.setSigla("AGRI");
        PlanEstudioFt001JpaEntity plan = new PlanEstudioFt001JpaEntity();
        plan.setId(UUID.randomUUID());
        plan.setCarrera(carrera);
        plan.setNombrePlan("Plan 2020");
        plan.setEstadoVigencia(EstadoVigenciaPlan.VIGENTE);
        ActividadCurricularPlanJpaEntity act1 = new ActividadCurricularPlanJpaEntity();
        act1.setId(UUID.randomUUID());
        act1.setPlanEstudio(plan);
        act1.setNombre("Álgebra I");
        act1.setEstadoDictado(EstadoDictadoActividad.ACTIVA);

        SolicitudAsignacionCurricularJpaEntity a1 = new SolicitudAsignacionCurricularJpaEntity();
        a1.setId(UUID.randomUUID());
        a1.setDesignacion(d1);
        a1.setCarrera(carrera);
        a1.setPlanEstudio(plan);
        a1.setActividadCurricular(act1);
        a1.setModalidadParticipacion(ModalidadParticipacionDocente.DESARROLLO_CLASES);
        a1.setHorasAsignadas(6);

        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.empty());
        when(solicitudRepository.findByDepartamentoAcademicoIdAndPeriodoAcademicoIdOrderByCreadoEnDesc(deptoCyT.getId(), p2026.getId()))
                .thenReturn(List.of(sol2026));
        when(designacionRepository.findBySolicitudIdOrderByCreadoEnAsc(sol2026.getId())).thenReturn(List.of(d1));
        when(asignacionRepository.findByDesignacionIdInOrderByCreadoEnAsc(List.of(d1.getId()))).thenReturn(List.of(a1));

        ReporteDesignacionConsultaDto rep = service.consultar(
                p2026.getId(), deptoCyT.getId(), null, null, null, null, null
        );

        assertEquals(1, rep.totalDocentesUnicos());
        assertEquals(1, rep.totalDesignacionesActivas());
        assertEquals(40, rep.totalHorasDedicacion());
        assertEquals(16, rep.totalHorasClases());
        assertEquals(12, rep.totalHorasInvestigacion());
        assertEquals(1, rep.asignacionesClases());
        assertEquals(0, rep.asignacionesSoloFinales());
        assertEquals(1, rep.resumenPorCargo().size());
    }

    @Test
    void compararPeriodos_clasificaAltaBajaModificadoYSinCambiosYCalculaDeltas() {
        SolicitudDesignacionJpaEntity sol2025 = sol(deptoCyT, p2025);
        SolicitudDesignacionJpaEntity sol2026 = sol(deptoCyT, p2026);

        CuerpoAcademicoMaestroJpaEntity docMod = doc("301", "Gómez", "Ana");
        CuerpoAcademicoMaestroJpaEntity docBaja = doc("302", "Pérez", "Luis");
        CuerpoAcademicoMaestroJpaEntity docAlta = doc("303", "Ruiz", "Carla");

        SolicitudDocenteDesignacionJpaEntity d2025Mod = desig(sol2025, docMod, ded20, 10, 10, 0, 0, 0, 0);
        SolicitudDocenteDesignacionJpaEntity d2025Baja = desig(sol2025, docBaja, ded20, 10, 0, 0, 0, 0, 0);

        SolicitudDocenteDesignacionJpaEntity d2026Mod = desig(sol2026, docMod, ded40, 20, 20, 0, 0, 0, 0);
        SolicitudDocenteDesignacionJpaEntity d2026Alta = desig(sol2026, docAlta, ded20, 10, 10, 0, 0, 0, 0);

        when(authenticatedUserProvider.getAuthenticatedUser()).thenReturn(Optional.empty());
        when(periodoRepository.findById(p2025.getId())).thenReturn(Optional.of(p2025));
        when(periodoRepository.findById(p2026.getId())).thenReturn(Optional.of(p2026));
        when(solicitudRepository.findByDepartamentoAcademicoIdAndPeriodoAcademicoIdOrderByCreadoEnDesc(deptoCyT.getId(), p2025.getId()))
                .thenReturn(List.of(sol2025));
        when(solicitudRepository.findByDepartamentoAcademicoIdAndPeriodoAcademicoIdOrderByCreadoEnDesc(deptoCyT.getId(), p2026.getId()))
                .thenReturn(List.of(sol2026));
        when(designacionRepository.findBySolicitudIdOrderByCreadoEnAsc(sol2025.getId()))
                .thenReturn(List.of(d2025Mod, d2025Baja));
        when(designacionRepository.findBySolicitudIdOrderByCreadoEnAsc(sol2026.getId()))
                .thenReturn(List.of(d2026Mod, d2026Alta));

        ComparacionPeriodosDesignacionDto comp = service.compararPeriodos(p2025.getId(), p2026.getId(), deptoCyT.getId());

        assertEquals(40, comp.horasDedicacionBase());
        assertEquals(60, comp.horasDedicacionComparado());
        assertEquals(20, comp.deltaHorasDedicacion());
        assertEquals(1, comp.cantidadAltas());
        assertEquals(1, comp.cantidadBajas());
        assertEquals(1, comp.cantidadModificados());
        assertEquals(0, comp.cantidadSinCambios());
    }

    @Test
    void compararPeriodos_rechazaMismoPeriodo() {
        assertThrows(DomainValidationException.class, () -> service.compararPeriodos(p2026.getId(), p2026.getId(), deptoCyT.getId()));
    }

    private SolicitudDesignacionJpaEntity sol(DepartamentoAcademicoJpaEntity d, PeriodoAcademicoJpaEntity p) {
        SolicitudDesignacionJpaEntity s = new SolicitudDesignacionJpaEntity();
        s.setId(UUID.randomUUID());
        s.setDepartamentoAcademico(d);
        s.setPeriodoAcademico(p);
        s.setTipoSolicitud(TipoSolicitudDesignacion.ANUAL);
        s.setEstado(EstadoSolicitudDesignacion.APROBADA);
        return s;
    }

    private CuerpoAcademicoMaestroJpaEntity doc(String dni, String ap, String nom) {
        CuerpoAcademicoMaestroJpaEntity d = new CuerpoAcademicoMaestroJpaEntity();
        d.setId(UUID.randomUUID());
        d.setDni(dni);
        d.setApellido(ap);
        d.setNombre(nom);
        d.setDepartamentoAcademico(deptoCyT);
        return d;
    }

    private SolicitudDocenteDesignacionJpaEntity desig(
            SolicitudDesignacionJpaEntity sol, CuerpoAcademicoMaestroJpaEntity doc, DedicacionDocenteJpaEntity ded,
            int c, int i, int e, int g, int t, int o) {
        SolicitudDocenteDesignacionJpaEntity d = new SolicitudDocenteDesignacionJpaEntity();
        d.setId(UUID.randomUUID());
        d.setSolicitud(sol);
        d.setDocente(doc);
        d.setCargoDocente(cargoAdjunto);
        d.setDedicacionDocente(ded);
        d.setTipoDesignacion(tipoRegular);
        d.setHorasDedicacion(ded.getHorasSemanales());
        d.setHorasClases(c);
        d.setHorasInvestigacion(i);
        d.setHorasExtension(e);
        d.setHorasGestion(g);
        d.setHorasDireccionTesis(t);
        d.setHorasOtras(o);
        d.setEstadoItem(EstadoItemDesignacion.NUEVO);
        return d;
    }
}
