package com.undec.acreditacion.infrastructure.autoevaluacion;

import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.infrastructure.autoevaluacion.dto.EquipamientoBibliotecaGt002Dto;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EquipamientoBibliotecaGt002JpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.EspacioFisicoJpaEntity;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEquipamientoBibliotecaGt002Repository;
import com.undec.acreditacion.infrastructure.autoevaluacion.persistence.SpringDataEspacioFisicoRepository;
import com.undec.acreditacion.infrastructure.persistence.postgres.SedeLocalizacionJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataSedeLocalizacionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
@RequestMapping("/api/autoevaluacion/equipamiento-biblioteca")
@Transactional
public class AutoevaluacionEquipamientoBibliotecaController {

    private static final Set<String> TIPOS_VALIDOS = Set.of(
            "EQUIPAMIENTO_DIDACTICO",
            "CENTRO_DOCUMENTACION",
            "RECURSO_INFORMATICO",
            "BASE_DATOS_BIBLIOGRAFICA"
    );

    private final SpringDataEquipamientoBibliotecaGt002Repository repository;
    private final SpringDataSedeLocalizacionRepository sedeRepository;
    private final SpringDataEspacioFisicoRepository espacioFisicoRepository;

    public AutoevaluacionEquipamientoBibliotecaController(
            SpringDataEquipamientoBibliotecaGt002Repository repository,
            SpringDataSedeLocalizacionRepository sedeRepository,
            SpringDataEspacioFisicoRepository espacioFisicoRepository
    ) {
        this.repository = Objects.requireNonNull(repository);
        this.sedeRepository = Objects.requireNonNull(sedeRepository);
        this.espacioFisicoRepository = Objects.requireNonNull(espacioFisicoRepository);
    }

    @GetMapping
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<EquipamientoBibliotecaGt002Dto>> listar(
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "procesoId", required = false) UUID procesoId,
            @RequestParam(value = "q", required = false) String q
    ) {
        String tipoNorm = (tipo != null && !tipo.isBlank()) ? tipo.trim().toUpperCase() : null;
        String qNorm = (q != null && !q.isBlank()) ? q.trim() : null;
        List<EquipamientoBibliotecaGt002JpaEntity> entities = procesoId != null
                ? repository.buscarPorProceso(procesoId, tipoNorm, qNorm)
                : repository.buscarMaestros(tipoNorm, qNorm);
        return ResponseEntity.ok(entities.stream().map(this::toDto).toList());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BIBLIOTECA', 'BEDELIA')")
    public ResponseEntity<EquipamientoBibliotecaGt002Dto> crear(
            @RequestBody EquipamientoBibliotecaGt002Dto dto
    ) {
        validar(dto);
        Instant now = Instant.now();
        boolean esCopiaProceso = dto.procesoId() != null && Boolean.FALSE.equals(dto.esMaestro());

        EquipamientoBibliotecaGt002JpaEntity entity = new EquipamientoBibliotecaGt002JpaEntity();
        entity.setId(UUID.randomUUID());
        entity.setEsMaestro(!esCopiaProceso);
        entity.setProcesoId(esCopiaProceso ? dto.procesoId() : null);
        entity.setActivo(true);
        entity.setCreadoEn(now);
        entity.setActualizadoEn(now);
        aplicar(entity, dto);

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(repository.save(entity)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BIBLIOTECA', 'BEDELIA')")
    public ResponseEntity<EquipamientoBibliotecaGt002Dto> actualizar(
            @PathVariable UUID id,
            @RequestBody EquipamientoBibliotecaGt002Dto dto
    ) {
        validar(dto);
        EquipamientoBibliotecaGt002JpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró el ítem de equipamiento/biblioteca con ID: " + id));
        aplicar(entity, dto);
        if (dto.activo() != null) {
            entity.setActivo(dto.activo());
        }
        entity.setActualizadoEn(Instant.now());
        return ResponseEntity.ok(toDto(repository.save(entity)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('AEA', 'INFRAESTRUCTURA', 'BIBLIOTECA', 'BEDELIA')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        EquipamientoBibliotecaGt002JpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No se encontró el ítem de equipamiento/biblioteca con ID: " + id));
        entity.setActivo(false);
        entity.setActualizadoEn(Instant.now());
        repository.save(entity);
        return ResponseEntity.noContent().build();
    }

    private void validar(EquipamientoBibliotecaGt002Dto dto) {
        if (dto == null) {
            throw new DomainValidationException("El cuerpo de la solicitud no puede estar vacío");
        }
        if (dto.denominacion() == null || dto.denominacion().isBlank()) {
            throw new DomainValidationException("La denominación es obligatoria");
        }
        if (dto.tipoRecurso() == null || dto.tipoRecurso().isBlank()) {
            throw new DomainValidationException("El tipo de recurso es obligatorio");
        }
        String tipo = dto.tipoRecurso().trim().toUpperCase();
        if (!TIPOS_VALIDOS.contains(tipo)) {
            throw new DomainValidationException(
                    "Tipo de recurso inválido. Valores permitidos: " + String.join(", ", TIPOS_VALIDOS));
        }
        if (dto.cantidad() != null && dto.cantidad() < 0) {
            throw new DomainValidationException("La cantidad no puede ser negativa");
        }
        if (dto.volumenesTitulos() != null && dto.volumenesTitulos() < 0) {
            throw new DomainValidationException("La cantidad de volúmenes/títulos no puede ser negativa");
        }
    }

    private void aplicar(EquipamientoBibliotecaGt002JpaEntity entity, EquipamientoBibliotecaGt002Dto dto) {
        entity.setDenominacion(dto.denominacion().trim());
        entity.setTipoRecurso(dto.tipoRecurso().trim().toUpperCase());
        entity.setCantidad(dto.cantidad());
        entity.setVolumenesTitulos(dto.volumenesTitulos());
        entity.setDescripcion(normalizar(dto.descripcion()));
        entity.setDisponibilidadHoraria(normalizar(dto.disponibilidadHoraria()));
        String estado = normalizar(dto.estadoOperativo());
        entity.setEstadoOperativo(estado != null ? estado.toUpperCase() : "OPERATIVO");
        entity.setResponsableArea(normalizar(dto.responsableArea()));
        entity.setObservaciones(normalizar(dto.observaciones()));

        if (dto.sedeId() != null) {
            SedeLocalizacionJpaEntity sede = sedeRepository.findById(dto.sedeId())
                    .orElseThrow(() -> new ResourceNotFoundException("No se encontró la sede con ID: " + dto.sedeId()));
            entity.setSede(sede);
        } else {
            entity.setSede(null);
        }

        if (dto.espacioFisicoId() != null) {
            EspacioFisicoJpaEntity espacio = espacioFisicoRepository.findById(dto.espacioFisicoId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "No se encontró el espacio físico con ID: " + dto.espacioFisicoId()));
            entity.setEspacioFisico(espacio);
        } else {
            entity.setEspacioFisico(null);
        }
    }

    private String normalizar(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private EquipamientoBibliotecaGt002Dto toDto(EquipamientoBibliotecaGt002JpaEntity e) {
        SedeLocalizacionJpaEntity sede = e.getSede();
        EspacioFisicoJpaEntity espacio = e.getEspacioFisico();
        return new EquipamientoBibliotecaGt002Dto(
                e.getId(),
                e.getDenominacion(),
                e.getTipoRecurso(),
                sede != null ? sede.getId() : null,
                sede != null ? sede.getNombre() : null,
                espacio != null ? espacio.getId() : null,
                espacio != null ? espacio.getDenominacion() : null,
                e.getCantidad(),
                e.getVolumenesTitulos(),
                e.getDescripcion(),
                e.getDisponibilidadHoraria(),
                e.getEstadoOperativo(),
                e.getResponsableArea(),
                e.getObservaciones(),
                e.isEsMaestro(),
                e.getProcesoId(),
                e.isActivo(),
                e.getCreadoEn(),
                e.getActualizadoEn()
        );
    }
}
