package com.undec.acreditacion.infrastructure.institucion;

import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.designacion.persistence.DepartamentoAcademicoJpaEntity;
import com.undec.acreditacion.infrastructure.designacion.persistence.SpringDataDepartamentoAcademicoRepository;
import com.undec.acreditacion.infrastructure.institucion.dto.ActualizacionDocenteGt009Dto;
import com.undec.acreditacion.infrastructure.institucion.dto.CambiarEstadoRequest;
import com.undec.acreditacion.infrastructure.institucion.dto.GuardarActualizacionDocenteGt009Request;
import com.undec.acreditacion.infrastructure.institucion.persistence.ActualizacionDocenteGt009JpaEntity;
import com.undec.acreditacion.infrastructure.institucion.persistence.SpringDataActualizacionDocenteGt009Repository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/institucion/actualizacion-docente")
@Transactional
public class ActualizacionDocenteGt009Controller {

    private static final Set<String> TIPOS_VALIDOS = Set.of(
            "POSGRADO", "CURSO", "TALLER", "CONGRESO", "ESTANCIA", "OTRO"
    );

    private final SpringDataActualizacionDocenteGt009Repository repository;
    private final SpringDataDepartamentoAcademicoRepository departamentoRepository;

    public ActualizacionDocenteGt009Controller(
            SpringDataActualizacionDocenteGt009Repository repository,
            SpringDataDepartamentoAcademicoRepository departamentoRepository
    ) {
        this.repository = Objects.requireNonNull(repository);
        this.departamentoRepository = Objects.requireNonNull(departamentoRepository);
    }

    @GetMapping
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ActualizacionDocenteGt009Dto>> listar(
            @RequestParam(value = "anio", required = false) Integer anio,
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "q", required = false) String q
    ) {
        String tipoNorm = (tipo != null && !tipo.isBlank()) ? tipo.trim().toUpperCase() : null;
        String qNorm = (q != null && !q.isBlank()) ? q.trim() : null;
        List<ActualizacionDocenteGt009Dto> resultado = repository.buscar(anio, tipoNorm, qNorm).stream()
                .map(this::toDto)
                .toList();
        return ResponseEntity.ok(resultado);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')")
    public ResponseEntity<ActualizacionDocenteGt009Dto> crear(
            @RequestBody GuardarActualizacionDocenteGt009Request request
    ) {
        validar(request);
        Instant now = Instant.now();
        ActualizacionDocenteGt009JpaEntity entity = new ActualizacionDocenteGt009JpaEntity();
        entity.setId(UUID.randomUUID());
        entity.setActivo(true);
        entity.setCreadoEn(now);
        entity.setActualizadoEn(now);
        aplicar(entity, request);

        ActualizacionDocenteGt009JpaEntity guardado = repository.save(entity);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(guardado));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')")
    public ResponseEntity<ActualizacionDocenteGt009Dto> actualizar(
            @PathVariable UUID id,
            @RequestBody GuardarActualizacionDocenteGt009Request request
    ) {
        validar(request);
        ActualizacionDocenteGt009JpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró el registro de actualización docente con ID: " + id));
        aplicar(entity, request);
        entity.setActualizadoEn(Instant.now());
        return ResponseEntity.ok(toDto(repository.save(entity)));
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO')")
    public ResponseEntity<ActualizacionDocenteGt009Dto> cambiarEstado(
            @PathVariable UUID id,
            @RequestParam(value = "activo", required = false) Boolean activoParam,
            @RequestBody(required = false) CambiarEstadoRequest body
    ) {
        ActualizacionDocenteGt009JpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró el registro de actualización docente con ID: " + id));
        boolean nuevoEstado = activoParam != null
                ? activoParam
                : (body != null && body.activo() != null ? body.activo() : !entity.isActivo());
        entity.setActivo(nuevoEstado);
        entity.setActualizadoEn(Instant.now());
        return ResponseEntity.ok(toDto(repository.save(entity)));
    }

    private void validar(GuardarActualizacionDocenteGt009Request req) {
        if (req == null) {
            throw new DomainValidationException("El cuerpo de la solicitud no puede estar vacío");
        }
        if (req.denominacion() == null || req.denominacion().isBlank()) {
            throw new DomainValidationException("La denominación de la actividad es obligatoria");
        }
        if (req.tipoActividad() == null || req.tipoActividad().isBlank()) {
            throw new DomainValidationException("El tipo de actividad es obligatorio");
        }
        String tipo = req.tipoActividad().trim().toUpperCase();
        if (!TIPOS_VALIDOS.contains(tipo)) {
            throw new DomainValidationException(
                    "Tipo de actividad inválido. Valores permitidos: " + String.join(", ", TIPOS_VALIDOS));
        }
        if (req.anio() == null || req.anio() < 1950 || req.anio() > 2100) {
            throw new DomainValidationException("El año debe estar comprendido entre 1950 y 2100");
        }
        if (req.cargaHoraria() != null && req.cargaHoraria() < 0) {
            throw new DomainValidationException("La carga horaria no puede ser negativa");
        }
        if (req.cantidadDocentesParticipantes() != null && req.cantidadDocentesParticipantes() < 0) {
            throw new DomainValidationException("La cantidad de docentes participantes no puede ser negativa");
        }
        if (req.fechaInicio() != null && req.fechaFin() != null && req.fechaFin().isBefore(req.fechaInicio())) {
            throw new DomainValidationException("La fecha de fin no puede ser anterior a la fecha de inicio");
        }
    }

    private void aplicar(ActualizacionDocenteGt009JpaEntity entity, GuardarActualizacionDocenteGt009Request req) {
        entity.setDenominacion(req.denominacion().trim());
        entity.setTipoActividad(req.tipoActividad().trim().toUpperCase());
        entity.setAnio(req.anio());
        entity.setFechaInicio(req.fechaInicio());
        entity.setFechaFin(req.fechaFin());
        entity.setCargaHoraria(req.cargaHoraria());
        entity.setInstitucionOrganizadora(normalizarTexto(req.institucionOrganizadora()));
        entity.setResolucionAprobacion(normalizarTexto(req.resolucionAprobacion()));
        entity.setCantidadDocentesParticipantes(req.cantidadDocentesParticipantes());
        entity.setDestinatarios(normalizarTexto(req.destinatarios()));
        entity.setObjetivos(normalizarTexto(req.objetivos()));
        entity.setObservaciones(normalizarTexto(req.observaciones()));

        if (req.departamentoAcademicoId() != null) {
            DepartamentoAcademicoJpaEntity depto = departamentoRepository.findById(req.departamentoAcademicoId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "No se encontró el departamento académico con ID: " + req.departamentoAcademicoId()));
            entity.setDepartamentoAcademico(depto);
        } else {
            entity.setDepartamentoAcademico(null);
        }
    }

    private String normalizarTexto(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ActualizacionDocenteGt009Dto toDto(ActualizacionDocenteGt009JpaEntity e) {
        DepartamentoAcademicoJpaEntity d = e.getDepartamentoAcademico();
        return new ActualizacionDocenteGt009Dto(
                e.getId(),
                e.getDenominacion(),
                e.getTipoActividad(),
                e.getAnio(),
                e.getFechaInicio(),
                e.getFechaFin(),
                e.getCargaHoraria(),
                e.getInstitucionOrganizadora(),
                d != null ? d.getId() : null,
                d != null ? d.getDenominacion() : null,
                e.getResolucionAprobacion(),
                e.getCantidadDocentesParticipantes(),
                e.getDestinatarios(),
                e.getObjetivos(),
                e.getObservaciones(),
                e.isActivo(),
                e.getCreadoEn(),
                e.getActualizadoEn()
        );
    }
}
