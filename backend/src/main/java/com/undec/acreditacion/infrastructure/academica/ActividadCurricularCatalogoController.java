package com.undec.acreditacion.infrastructure.academica;

import com.undec.acreditacion.infrastructure.academica.dto.ActividadCurricularCatalogoDto;
import com.undec.acreditacion.infrastructure.academica.dto.GuardarActividadCatalogoRequest;
import com.undec.acreditacion.infrastructure.academica.service.ActividadCurricularCatalogoService;
import com.undec.acreditacion.infrastructure.estandares.dto.FichaEstandarActividadDto;
import com.undec.acreditacion.infrastructure.estandares.dto.GuardarFichaEstandarRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/academica/actividades-curriculares")
public class ActividadCurricularCatalogoController {

    private final ActividadCurricularCatalogoService service;

    public ActividadCurricularCatalogoController(ActividadCurricularCatalogoService service) {
        this.service = Objects.requireNonNull(service);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'CONSULTA_INSTITUCIONAL', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'DIRECTOR_DEPARTAMENTO', 'COMISION_AUTOEVALUACION', 'INFRAESTRUCTURA', 'BEDELIA', 'DOCENTE')")
    public ResponseEntity<List<ActividadCurricularCatalogoDto>> listar(
            @RequestParam(required = false) UUID carreraId,
            @RequestParam(required = false) UUID planEstudioId,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(service.listar(carreraId, planEstudioId, q));
    }

    @GetMapping("/{catalogoId}")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'CONSULTA_INSTITUCIONAL', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'DIRECTOR_DEPARTAMENTO', 'COMISION_AUTOEVALUACION', 'INFRAESTRUCTURA', 'BEDELIA', 'DOCENTE')")
    public ResponseEntity<ActividadCurricularCatalogoDto> obtenerDetalle(@PathVariable UUID catalogoId) {
        return ResponseEntity.ok(service.obtenerDetalle(catalogoId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA')")
    public ResponseEntity<ActividadCurricularCatalogoDto> crear(@RequestBody GuardarActividadCatalogoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(request));
    }

    @PutMapping("/{catalogoId}")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA')")
    public ResponseEntity<ActividadCurricularCatalogoDto> actualizar(
            @PathVariable UUID catalogoId,
            @RequestBody GuardarActividadCatalogoRequest request
    ) {
        return ResponseEntity.ok(service.actualizar(catalogoId, request));
    }

    @PutMapping("/{catalogoId}/planes/{planEstudioId}/ficha")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'COMISION_AUTOEVALUACION', 'DOCENTE')")
    public ResponseEntity<FichaEstandarActividadDto> guardarFichaPorPlan(
            @PathVariable UUID catalogoId,
            @PathVariable UUID planEstudioId,
            @RequestBody GuardarFichaEstandarRequest request
    ) {
        return ResponseEntity.ok(service.guardarFichaPorPlan(catalogoId, planEstudioId, request));
    }
}
