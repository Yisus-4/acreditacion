package com.undec.acreditacion.infrastructure.designacion.service;

import com.undec.acreditacion.domain.entities.*;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.ActividadCurricularPlanJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.PlanEstudioFt001JpaEntity;
import com.undec.acreditacion.infrastructure.datoscentrales.persistence.CuerpoAcademicoMaestroJpaEntity;
import com.undec.acreditacion.infrastructure.designacion.dto.AsignacionCurricularPeriodoDto;
import com.undec.acreditacion.infrastructure.designacion.dto.ComparacionPeriodosDesignacionDto;
import com.undec.acreditacion.infrastructure.designacion.dto.ReporteDesignacionConsultaDto;
import com.undec.acreditacion.infrastructure.designacion.persistence.*;
import com.undec.acreditacion.infrastructure.persistence.postgres.CarreraJpaEntity;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReportesDesignacionService {

    private static final Set<String> ROLES_VISION_INSTITUCIONAL = Set.of(
            CodigosRol.AEA,
            CodigosRol.SECRETARIA_ACADEMICA,
            CodigosRol.CONSULTA_INSTITUCIONAL,
            CodigosRol.DIRECTOR_ESCUELA,
            CodigosRol.DIRECTOR_CARRERA
    );

    private final SpringDataSolicitudDesignacionRepository solicitudRepository;
    private final SpringDataSolicitudDocenteDesignacionRepository designacionRepository;
    private final SpringDataSolicitudAsignacionCurricularRepository asignacionRepository;
    private final SpringDataPeriodoAcademicoRepository periodoRepository;
    private final AuthenticatedUserProvider authenticatedUserProvider;

    public ReportesDesignacionService(
            SpringDataSolicitudDesignacionRepository solicitudRepository,
            SpringDataSolicitudDocenteDesignacionRepository designacionRepository,
            SpringDataSolicitudAsignacionCurricularRepository asignacionRepository,
            SpringDataPeriodoAcademicoRepository periodoRepository,
            AuthenticatedUserProvider authenticatedUserProvider
    ) {
        this.solicitudRepository = Objects.requireNonNull(solicitudRepository);
        this.designacionRepository = Objects.requireNonNull(designacionRepository);
        this.asignacionRepository = Objects.requireNonNull(asignacionRepository);
        this.periodoRepository = Objects.requireNonNull(periodoRepository);
        this.authenticatedUserProvider = authenticatedUserProvider;
    }

    public ReporteDesignacionConsultaDto consultar(
            UUID periodoId,
            UUID departamentoId,
            UUID docenteId,
            UUID cargoId,
            UUID dedicacionId,
            UUID carreraId,
            ModalidadParticipacionDocente modalidad
    ) {
        UUID deptoEfectivo = resolverDepartamentoLectura(departamentoId);
        List<SolicitudDesignacionJpaEntity> solicitudes = buscarSolicitudes(periodoId, deptoEfectivo);
        List<SolicitudDocenteDesignacionJpaEntity> vigentes = extraerDesignacionesVigentes(solicitudes);

        // Filtrar por docente, cargo y dedicación
        List<SolicitudDocenteDesignacionJpaEntity> filtradas = vigentes.stream()
                .filter(d -> docenteId == null || d.getDocente().getId().equals(docenteId))
                .filter(d -> cargoId == null || d.getCargoDocente().getId().equals(cargoId))
                .filter(d -> dedicacionId == null || d.getDedicacionDocente().getId().equals(dedicacionId))
                .toList();

        List<UUID> ids = filtradas.stream().map(SolicitudDocenteDesignacionJpaEntity::getId).toList();
        Map<UUID, List<SolicitudAsignacionCurricularJpaEntity>> asigsMap = ids.isEmpty()
                ? Map.of()
                : asignacionRepository.findByDesignacionIdInOrderByCreadoEnAsc(ids).stream()
                        .collect(Collectors.groupingBy(a -> a.getDesignacion().getId()));

        // Si hay filtro de carrera o modalidad, filtrar designaciones que tengan al menos 1 asignación que matchee
        List<ReporteDesignacionConsultaDto.FilaReporteDesignacionDto> filas = new ArrayList<>();
        Set<UUID> docentesUnicos = new HashSet<>();
        int sumDed = 0, sumCla = 0, sumInv = 0, sumExt = 0, sumGes = 0, sumTes = 0, sumOtr = 0;
        int alertas = 0, asigClases = 0, asigFinales = 0;

        Map<String, int[]> porCargo = new LinkedHashMap<>();
        Map<String, int[]> porDed = new LinkedHashMap<>();

        for (SolicitudDocenteDesignacionJpaEntity d : filtradas) {
            List<SolicitudAsignacionCurricularJpaEntity> asigsDoc = asigsMap.getOrDefault(d.getId(), List.of());
            List<SolicitudAsignacionCurricularJpaEntity> asigsFiltradas = asigsDoc.stream()
                    .filter(a -> carreraId == null || a.getCarrera().getId().equals(carreraId))
                    .filter(a -> modalidad == null || a.getModalidadParticipacion() == modalidad)
                    .toList();

            if ((carreraId != null || modalidad != null) && asigsFiltradas.isEmpty()) {
                continue;
            }

            int hDed = safe(d.getHorasDedicacion());
            int hCla = safe(d.getHorasClases());
            int hInv = safe(d.getHorasInvestigacion());
            int hExt = safe(d.getHorasExtension());
            int hGes = safe(d.getHorasGestion());
            int hTes = safe(d.getHorasDireccionTesis());
            int hOtr = safe(d.getHorasOtras());
            int hDist = d.totalHorasDistribuidas();
            int hSin = Math.max(0, hDed - hDist);
            boolean tieneAlerta = hSin > 0;

            docentesUnicos.add(d.getDocente().getId());
            sumDed += hDed;
            sumCla += hCla;
            sumInv += hInv;
            sumExt += hExt;
            sumGes += hGes;
            sumTes += hTes;
            sumOtr += hOtr;
            if (tieneAlerta) alertas++;

            for (SolicitudAsignacionCurricularJpaEntity a : asigsFiltradas) {
                if (a.getModalidadParticipacion() == ModalidadParticipacionDocente.EVALUACION_FINALES) {
                    asigFinales++;
                } else {
                    asigClases++;
                }
            }

            porCargo.computeIfAbsent(d.getCargoDocente().getNombre(), k -> new int[2]);
            porCargo.get(d.getCargoDocente().getNombre())[0]++;
            porCargo.get(d.getCargoDocente().getNombre())[1] += hDed;

            porDed.computeIfAbsent(d.getDedicacionDocente().getNombre(), k -> new int[2]);
            porDed.get(d.getDedicacionDocente().getNombre())[0]++;
            porDed.get(d.getDedicacionDocente().getNombre())[1] += hDed;

            SolicitudDesignacionJpaEntity sol = d.getSolicitud();
            filas.add(new ReporteDesignacionConsultaDto.FilaReporteDesignacionDto(
                    d.getId(),
                    sol.getId(),
                    sol.getDepartamentoAcademico().getDenominacion(),
                    sol.getPeriodoAcademico().getDenominacion(),
                    sol.getPeriodoAcademico().getAnio(),
                    sol.getEstado().name(),
                    d.getDocente().getId(),
                    d.getDocente().getDni(),
                    d.getDocente().getApellido(),
                    d.getDocente().getNombre(),
                    d.getCargoDocente().getNombre(),
                    d.getDedicacionDocente().getNombre(),
                    hDed,
                    d.getTipoDesignacion().getNombre(),
                    hCla, hInv, hExt, hGes, hTes, hOtr,
                    hDist, hSin, tieneAlerta,
                    asigsFiltradas.stream().map(this::toAsignacionDto).toList()
            ));
        }

        List<ReporteDesignacionConsultaDto.ResumenConteoHorasDto> resumenCargos = porCargo.entrySet().stream()
                .map(e -> new ReporteDesignacionConsultaDto.ResumenConteoHorasDto(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
        List<ReporteDesignacionConsultaDto.ResumenConteoHorasDto> resumenDeds = porDed.entrySet().stream()
                .map(e -> new ReporteDesignacionConsultaDto.ResumenConteoHorasDto(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        return new ReporteDesignacionConsultaDto(
                docentesUnicos.size(),
                filas.size(),
                sumDed, sumCla, sumInv, sumExt, sumGes, sumTes, sumOtr,
                alertas,
                asigClases,
                asigFinales,
                resumenCargos,
                resumenDeds,
                filas
        );
    }

    public ComparacionPeriodosDesignacionDto compararPeriodos(
            UUID periodoBaseId,
            UUID periodoComparadoId,
            UUID departamentoId
    ) {
        if (periodoBaseId == null || periodoComparadoId == null) {
            throw new DomainValidationException("Debe seleccionar ambos períodos académicos para comparar (RF11.7).");
        }
        if (periodoBaseId.equals(periodoComparadoId)) {
            throw new DomainValidationException("Debe seleccionar dos períodos académicos distintos para comparar.");
        }

        UUID deptoEfectivo = resolverDepartamentoLectura(departamentoId);
        PeriodoAcademicoJpaEntity pBase = periodoRepository.findById(periodoBaseId)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el período base ID: " + periodoBaseId));
        PeriodoAcademicoJpaEntity pComp = periodoRepository.findById(periodoComparadoId)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el período comparado ID: " + periodoComparadoId));

        List<SolicitudDocenteDesignacionJpaEntity> vigBase =
                extraerDesignacionesVigentes(buscarSolicitudes(periodoBaseId, deptoEfectivo));
        List<SolicitudDocenteDesignacionJpaEntity> vigComp =
                extraerDesignacionesVigentes(buscarSolicitudes(periodoComparadoId, deptoEfectivo));

        Map<UUID, List<SolicitudDocenteDesignacionJpaEntity>> mapBase = vigBase.stream()
                .collect(Collectors.groupingBy(d -> d.getDocente().getId()));
        Map<UUID, List<SolicitudDocenteDesignacionJpaEntity>> mapComp = vigComp.stream()
                .collect(Collectors.groupingBy(d -> d.getDocente().getId()));

        Set<UUID> todosDocentes = new LinkedHashSet<>();
        todosDocentes.addAll(mapBase.keySet());
        todosDocentes.addAll(mapComp.keySet());

        List<ComparacionPeriodosDesignacionDto.FilaComparacionDocenteDto> detalles = new ArrayList<>();
        int altas = 0, bajas = 0, modificados = 0, sinCambios = 0;

        for (UUID docId : todosDocentes) {
            List<SolicitudDocenteDesignacionJpaEntity> lBase = mapBase.getOrDefault(docId, List.of());
            List<SolicitudDocenteDesignacionJpaEntity> lComp = mapComp.getOrDefault(docId, List.of());

            SolicitudDocenteDesignacionJpaEntity ref = !lComp.isEmpty() ? lComp.get(0) : lBase.get(0);
            CuerpoAcademicoMaestroJpaEntity doc = ref.getDocente();
            String deptoNombre = ref.getSolicitud().getDepartamentoAcademico().getDenominacion();

            int hBase = lBase.stream().mapToInt(d -> safe(d.getHorasDedicacion())).sum();
            int hComp = lComp.stream().mapToInt(d -> safe(d.getHorasDedicacion())).sum();
            String resBase = resumirCargosDocente(lBase);
            String resComp = resumirCargosDocente(lComp);

            String estado;
            if (lBase.isEmpty()) {
                estado = "ALTA";
                altas++;
            } else if (lComp.isEmpty()) {
                estado = "BAJA";
                bajas++;
            } else if (hBase != hComp || !resBase.equals(resComp)) {
                estado = "MODIFICADO";
                modificados++;
            } else {
                estado = "SIN_CAMBIOS";
                sinCambios++;
            }

            detalles.add(new ComparacionPeriodosDesignacionDto.FilaComparacionDocenteDto(
                    doc.getId(),
                    doc.getDni(),
                    doc.getApellido(),
                    doc.getNombre(),
                    deptoNombre,
                    estado,
                    resBase,
                    resComp,
                    hBase,
                    hComp,
                    hComp - hBase
            ));
        }

        detalles.sort(Comparator.comparing(ComparacionPeriodosDesignacionDto.FilaComparacionDocenteDto::docenteApellido)
                .thenComparing(ComparacionPeriodosDesignacionDto.FilaComparacionDocenteDto::docenteNombre));

        int hDedBase = vigBase.stream().mapToInt(d -> safe(d.getHorasDedicacion())).sum();
        int hDedComp = vigComp.stream().mapToInt(d -> safe(d.getHorasDedicacion())).sum();

        return new ComparacionPeriodosDesignacionDto(
                pBase.getId(), pBase.getDenominacion(), pBase.getAnio(),
                pComp.getId(), pComp.getDenominacion(), pComp.getAnio(),
                mapBase.size(), mapComp.size(),
                hDedBase, hDedComp, hDedComp - hDedBase,
                vigBase.stream().mapToInt(d -> safe(d.getHorasClases())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasClases())).sum(),
                vigBase.stream().mapToInt(d -> safe(d.getHorasInvestigacion())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasInvestigacion())).sum(),
                vigBase.stream().mapToInt(d -> safe(d.getHorasExtension())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasExtension())).sum(),
                vigBase.stream().mapToInt(d -> safe(d.getHorasGestion())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasGestion())).sum(),
                vigBase.stream().mapToInt(d -> safe(d.getHorasDireccionTesis())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasDireccionTesis())).sum(),
                vigBase.stream().mapToInt(d -> safe(d.getHorasOtras())).sum(),
                vigComp.stream().mapToInt(d -> safe(d.getHorasOtras())).sum(),
                altas, bajas, modificados, sinCambios,
                detalles
        );
    }

    // --- Helpers ---

    private List<SolicitudDesignacionJpaEntity> buscarSolicitudes(UUID periodoId, UUID deptoId) {
        if (deptoId != null && periodoId != null) {
            return solicitudRepository.findByDepartamentoAcademicoIdAndPeriodoAcademicoIdOrderByCreadoEnDesc(deptoId, periodoId);
        }
        if (deptoId != null) {
            return solicitudRepository.findByDepartamentoAcademicoIdOrderByCreadoEnDesc(deptoId);
        }
        if (periodoId != null) {
            return solicitudRepository.findByPeriodoAcademicoIdOrderByCreadoEnDesc(periodoId);
        }
        return solicitudRepository.findAllByOrderByCreadoEnDesc();
    }

    private List<SolicitudDocenteDesignacionJpaEntity> extraerDesignacionesVigentes(
            List<SolicitudDesignacionJpaEntity> solicitudes
    ) {
        List<SolicitudDocenteDesignacionJpaEntity> todosActivos = new ArrayList<>();
        for (SolicitudDesignacionJpaEntity s : solicitudes) {
            for (SolicitudDocenteDesignacionJpaEntity d : designacionRepository.findBySolicitudIdOrderByCreadoEnAsc(s.getId())) {
                if (d.getEstadoItem() != EstadoItemDesignacion.EXCLUIDO) {
                    todosActivos.add(d);
                }
            }
        }
        // Excluir cargos reemplazados dentro del mismo período por una solicitud EXTRAORDINARIA
        Set<UUID> reemplazados = new HashSet<>();
        Map<UUID, Set<UUID>> idsPorPeriodo = new HashMap<>();
        for (SolicitudDocenteDesignacionJpaEntity d : todosActivos) {
            idsPorPeriodo.computeIfAbsent(d.getSolicitud().getPeriodoAcademico().getId(), k -> new HashSet<>())
                    .add(d.getId());
        }
        for (SolicitudDocenteDesignacionJpaEntity d : todosActivos) {
            UUID orig = d.getDesignacionOrigenId();
            if (orig != null && idsPorPeriodo.getOrDefault(d.getSolicitud().getPeriodoAcademico().getId(), Set.of()).contains(orig)) {
                reemplazados.add(orig);
            }
        }
        return todosActivos.stream()
                .filter(d -> !reemplazados.contains(d.getId()))
                .toList();
    }

    private UUID resolverDepartamentoLectura(UUID requestedDeptoId) {
        if (authenticatedUserProvider == null) {
            return requestedDeptoId;
        }
        Optional<User> userOpt = authenticatedUserProvider.getAuthenticatedUser();
        if (userOpt.isEmpty()) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken)) {
                throw new DomainValidationException(
                        "No se pudo verificar la identidad vigente del usuario autenticado (RNF01).");
            }
            return requestedDeptoId;
        }
        User user = userOpt.get();
        Set<String> codes = user.getRoles().stream().map(Role::getCode).collect(Collectors.toSet());
        boolean tieneVisionInstitucional = codes.stream().anyMatch(ROLES_VISION_INSTITUCIONAL::contains);
        if (!tieneVisionInstitucional && codes.contains(CodigosRol.DIRECTOR_DEPARTAMENTO)) {
            UUID miDepto = user.getDepartamentoAcademicoId();
            if (miDepto == null) {
                throw new DomainValidationException(
                        "Su usuario Director de Departamento no tiene un Departamento Académico asignado.");
            }
            return miDepto;
        }
        return requestedDeptoId;
    }

    private static String resumirCargosDocente(List<SolicitudDocenteDesignacionJpaEntity> lista) {
        if (lista.isEmpty()) return "—";
        return lista.stream()
                .map(d -> d.getCargoDocente().getNombre() + " · " + d.getDedicacionDocente().getNombre()
                        + " (" + safe(d.getHorasDedicacion()) + "h)")
                .sorted()
                .collect(Collectors.joining(" + "));
    }

    private AsignacionCurricularPeriodoDto toAsignacionDto(SolicitudAsignacionCurricularJpaEntity a) {
        CarreraJpaEntity carrera = a.getCarrera();
        PlanEstudioFt001JpaEntity plan = a.getPlanEstudio();
        ActividadCurricularPlanJpaEntity act = a.getActividadCurricular();
        return new AsignacionCurricularPeriodoDto(
                a.getId(),
                carrera.getId(),
                carrera.getNombre(),
                carrera.getSigla(),
                plan.getId(),
                plan.getNombrePlan(),
                plan.getEstadoVigencia(),
                act.getId(),
                act.getCodigo(),
                act.getNombre(),
                act.getEstadoDictado(),
                act.getHorasSemanales(),
                a.getModalidadParticipacion(),
                a.getHorasAsignadas(),
                a.getObservaciones()
        );
    }

    private static int safe(Integer v) {
        return v != null ? v : 0;
    }
}
