package com.undec.acreditacion.infrastructure.designacion;

import com.undec.acreditacion.domain.entities.ModalidadParticipacionDocente;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.designacion.dto.ComparacionPeriodosDesignacionDto;
import com.undec.acreditacion.infrastructure.designacion.dto.ReporteDesignacionConsultaDto;
import com.undec.acreditacion.infrastructure.designacion.service.ReportesDesignacionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping({"/api/academica/reportes-designacion", "/api/datos-centrales/reportes-designacion"})
@PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_DEPARTAMENTO', 'CONSULTA_INSTITUCIONAL', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA')")
public class ReportesDesignacionController {

    private final ReportesDesignacionService service;

    public ReportesDesignacionController(ReportesDesignacionService service) {
        this.service = Objects.requireNonNull(service);
    }

    @GetMapping("/consulta")
    public ResponseEntity<ReporteDesignacionConsultaDto> consultar(
            @RequestParam(required = false) UUID periodoId,
            @RequestParam(required = false) UUID departamentoId,
            @RequestParam(required = false) UUID docenteId,
            @RequestParam(required = false) UUID cargoId,
            @RequestParam(required = false) UUID dedicacionId,
            @RequestParam(required = false) UUID carreraId,
            @RequestParam(required = false) ModalidadParticipacionDocente modalidad
    ) {
        return ResponseEntity.ok(service.consultar(
                periodoId, departamentoId, docenteId, cargoId, dedicacionId, carreraId, modalidad
        ));
    }

    @GetMapping("/comparar")
    public ResponseEntity<ComparacionPeriodosDesignacionDto> comparar(
            @RequestParam UUID periodoBaseId,
            @RequestParam UUID periodoComparadoId,
            @RequestParam(required = false) UUID departamentoId
    ) {
        return ResponseEntity.ok(service.compararPeriodos(periodoBaseId, periodoComparadoId, departamentoId));
    }

    @ExceptionHandler(DomainValidationException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(DomainValidationException ex) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(Map.of(
                "status", 422,
                "error", ex.getMessage() != null ? ex.getMessage() : "Error de validación"
        ));
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "status", 404,
                "error", ex.getMessage() != null ? ex.getMessage() : "Recurso no encontrado"
        ));
    }
}
