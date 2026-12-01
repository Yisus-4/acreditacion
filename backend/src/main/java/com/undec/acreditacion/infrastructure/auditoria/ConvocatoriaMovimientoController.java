package com.undec.acreditacion.infrastructure.auditoria;

import com.undec.acreditacion.infrastructure.auditoria.dto.ConvocatoriaMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.service.ConvocatoriaMovimientoService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class ConvocatoriaMovimientoController {

    private final ConvocatoriaMovimientoService movimientoService;

    public ConvocatoriaMovimientoController(ConvocatoriaMovimientoService movimientoService) {
        this.movimientoService = movimientoService;
    }

    @GetMapping("/api/convocatorias/{id}/movimientos")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'COMISION_AUTOEVALUACION', 'DOCENTE', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA')")
    public ResponseEntity<List<ConvocatoriaMovimientoDto>> listarPorConvocatoriaOProceso(
            @PathVariable UUID id,
            @RequestParam(required = false) String etapa,
            @RequestParam(required = false) UUID procesoId,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(movimientoService.listarPorConvocatoriaOProceso(id, etapa, procesoId, q));
    }

    @GetMapping("/api/actividades/{actividadId}/movimientos")
    @PreAuthorize("hasAnyRole('AEA', 'SECRETARIA_ACADEMICA', 'DIRECTOR_ESCUELA', 'DIRECTOR_CARRERA', 'COMISION_AUTOEVALUACION', 'DOCENTE', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD', 'BIBLIOTECA')")
    public ResponseEntity<List<ConvocatoriaMovimientoDto>> listarPorActividad(@PathVariable UUID actividadId) {
        return ResponseEntity.ok(movimientoService.listarPorActividad(actividadId));
    }
}
