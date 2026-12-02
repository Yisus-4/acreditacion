package com.undec.acreditacion.infrastructure.auditoria;

import com.undec.acreditacion.infrastructure.auditoria.dto.AutoevaluacionMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.service.AutoevaluacionHistorialService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/autoevaluacion")
public class AutoevaluacionHistorialController {

    private final AutoevaluacionHistorialService historialService;

    public AutoevaluacionHistorialController(AutoevaluacionHistorialService historialService) {
        this.historialService = historialService;
    }

    @GetMapping("/procesos/{procesoId}/historial")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'COMISION_AUTOEVALUACION', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA', 'DOCENTE')")
    public ResponseEntity<List<AutoevaluacionMovimientoDto>> listarPorProceso(
            @PathVariable UUID procesoId,
            @RequestParam(required = false) String dimension,
            @RequestParam(required = false) String origen,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(historialService.listarPorProceso(procesoId, dimension, origen, q));
    }

    @GetMapping("/convocatorias/{convocatoriaId}/historial")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'COMISION_AUTOEVALUACION', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA', 'DOCENTE')")
    public ResponseEntity<List<AutoevaluacionMovimientoDto>> listarPorConvocatoria(
            @PathVariable UUID convocatoriaId,
            @RequestParam(required = false) UUID procesoId,
            @RequestParam(required = false) String dimension,
            @RequestParam(required = false) String origen,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(historialService.listarPorConvocatoria(convocatoriaId, procesoId, dimension, origen, q));
    }
}
