package com.undec.acreditacion.infrastructure.auditoria.service;

import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.ProcesoAcreditacion;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.ProcesoAcreditacionRepositoryPort;
import com.undec.acreditacion.infrastructure.auditoria.dto.AutoevaluacionMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.persistence.AutoevaluacionMovimientoJpaEntity;
import com.undec.acreditacion.infrastructure.auditoria.persistence.SpringDataAutoevaluacionMovimientoRepository;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
public class AutoevaluacionHistorialService {

    private static final Logger log = LoggerFactory.getLogger(AutoevaluacionHistorialService.class);

    private static final Set<String> DIMENSIONES_VALIDAS = Set.of(
            "GENERAL",
            "INFRAESTRUCTURA",
            "AMBITOS_FORMACION",
            "ORGANIZACION_UA",
            "ESTRUCTURA_CURRICULAR",
            "ESTUDIANTES_GRADUADOS",
            "CUERPO_ACADEMICO"
    );

    private static final Set<String> ORIGENES_VALIDOS = Set.of(
            "MANUAL",
            "SINCRONIZACION",
            "AUTOMATICO",
            "PROPAGACION_BIDIRECCIONAL"
    );

    private final SpringDataAutoevaluacionMovimientoRepository movimientoRepository;
    private final ConvocatoriaEscuelaRepositoryPort convocatoriaEscuelaRepository;
    private final ProcesoAcreditacionRepositoryPort procesoRepository;
    private final CarreraRepositoryPort carreraRepository;
    private final AuthenticatedUserProvider authenticatedUserProvider;

    public AutoevaluacionHistorialService(
            SpringDataAutoevaluacionMovimientoRepository movimientoRepository,
            ConvocatoriaEscuelaRepositoryPort convocatoriaEscuelaRepository,
            ProcesoAcreditacionRepositoryPort procesoRepository,
            CarreraRepositoryPort carreraRepository,
            AuthenticatedUserProvider authenticatedUserProvider
    ) {
        this.movimientoRepository = movimientoRepository;
        this.convocatoriaEscuelaRepository = convocatoriaEscuelaRepository;
        this.procesoRepository = procesoRepository;
        this.carreraRepository = carreraRepository;
        this.authenticatedUserProvider = authenticatedUserProvider;
    }

    @Transactional
    public void registrar(
            UUID procesoId,
            String dimension,
            String subseccion,
            String tipoEvento,
            String entidadTipo,
            UUID entidadId,
            String entidadEtiqueta,
            String resumen,
            String valorAnterior,
            String valorNuevo,
            String motivo,
            String origenCambio
    ) {
        if (procesoId == null) {
            return;
        }
        try {
            UUID resolvedConvocatoriaId = convocatoriaEscuelaRepository != null
                    ? convocatoriaEscuelaRepository.findByProcesoId(procesoId).map(Convocatoria::getId).orElse(null)
                    : null;
            UUID resolvedCarreraId = procesoRepository != null
                    ? procesoRepository.findById(procesoId).map(ProcesoAcreditacion::getCarreraId).orElse(null)
                    : null;

            Optional<User> userOpt = authenticatedUserProvider != null
                    ? authenticatedUserProvider.getAuthenticatedUser()
                    : Optional.empty();

            String dimNorm = normalizarDimension(dimension);
            String origenNorm = normalizarOrigen(origenCambio);

            AutoevaluacionMovimientoJpaEntity entity = new AutoevaluacionMovimientoJpaEntity();
            entity.setId(UUID.randomUUID());
            entity.setConvocatoriaId(resolvedConvocatoriaId);
            entity.setProcesoId(procesoId);
            entity.setCarreraId(resolvedCarreraId);
            entity.setDimension(dimNorm);
            entity.setSubseccion(truncate(trimOrNull(subseccion), 60));
            entity.setTipoEvento(truncate(tipoEvento != null && !tipoEvento.isBlank() ? tipoEvento.trim() : "MOVIMIENTO", 60));
            entity.setEntidadTipo(truncate(trimOrNull(entidadTipo), 60));
            entity.setEntidadId(entidadId);
            entity.setEntidadEtiqueta(truncate(trimOrNull(entidadEtiqueta), 320));
            entity.setResumen(resumen != null && !resumen.isBlank() ? resumen.trim() : entity.getTipoEvento());
            entity.setValorAnterior(trimOrNull(valorAnterior));
            entity.setValorNuevo(trimOrNull(valorNuevo));
            entity.setMotivo(trimOrNull(motivo));
            entity.setOrigenCambio(origenNorm);
            entity.setUsuarioId(userOpt.map(User::getId).orElse(null));
            entity.setUsuarioNombre(userOpt.map(this::resolverNombreUsuario).orElse("Sistema"));
            entity.setUsuarioRol(userOpt.map(this::resolverRolPrincipal).orElse(null));
            entity.setCreadoEn(Instant.now());

            movimientoRepository.save(entity);
        } catch (Exception ex) {
            log.warn("No se pudo registrar movimiento de autoevaluación ({}): {}", tipoEvento, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<AutoevaluacionMovimientoDto> listarPorProceso(
            UUID procesoId,
            String dimension,
            String origen,
            String query
    ) {
        if (procesoRepository != null && carreraRepository != null) {
            procesoRepository.findById(procesoId)
                    .map(ProcesoAcreditacion::getCarreraId)
                    .flatMap(carreraRepository::findById)
                    .map(Carrera::getUnidadAcademicaId)
                    .ifPresent(this::validarAccesoEscuela);
        }
        List<AutoevaluacionMovimientoJpaEntity> raw = movimientoRepository.findByProcesoIdOrderByCreadoEnDesc(procesoId);
        return filtrarYMapear(raw, null, dimension, origen, query);
    }

    @Transactional(readOnly = true)
    public List<AutoevaluacionMovimientoDto> listarPorConvocatoria(
            UUID convocatoriaId,
            UUID filtroProcesoId,
            String dimension,
            String origen,
            String query
    ) {
        if (convocatoriaEscuelaRepository != null) {
            convocatoriaEscuelaRepository.findById(convocatoriaId)
                    .map(Convocatoria::getUnidadAcademicaId)
                    .ifPresent(this::validarAccesoEscuela);
        }
        List<AutoevaluacionMovimientoJpaEntity> raw = movimientoRepository.findByConvocatoriaIdOrderByCreadoEnDesc(convocatoriaId);
        return filtrarYMapear(raw, filtroProcesoId, dimension, origen, query);
    }

    private List<AutoevaluacionMovimientoDto> filtrarYMapear(
            List<AutoevaluacionMovimientoJpaEntity> raw,
            UUID filtroProcesoId,
            String dimension,
            String origen,
            String query
    ) {
        String dimNorm = dimension != null && !dimension.isBlank() ? dimension.trim().toUpperCase(Locale.ROOT) : null;
        String origenNorm = origen != null && !origen.isBlank() ? origen.trim().toUpperCase(Locale.ROOT) : null;
        String qNorm = query != null && !query.isBlank() ? query.trim().toLowerCase(Locale.ROOT) : null;

        Map<UUID, String> carreraCache = new HashMap<>();
        return raw.stream()
                .filter(m -> filtroProcesoId == null || filtroProcesoId.equals(m.getProcesoId()))
                .filter(m -> dimNorm == null || dimNorm.equalsIgnoreCase(m.getDimension()))
                .filter(m -> origenNorm == null || origenNorm.equalsIgnoreCase(m.getOrigenCambio()))
                .filter(m -> qNorm == null || coincideTexto(m, qNorm))
                .map(m -> toDto(m, resolverNombreCarrera(m.getCarreraId(), carreraCache)))
                .toList();
    }

    private String resolverNombreCarrera(UUID carreraId, Map<UUID, String> cache) {
        if (carreraId == null || carreraRepository == null) {
            return null;
        }
        return cache.computeIfAbsent(carreraId, id ->
                carreraRepository.findById(id).map(Carrera::getNombre).orElse(null));
    }

    private void validarAccesoEscuela(UUID targetUaId) {
        if (targetUaId == null || authenticatedUserProvider == null) {
            return;
        }
        Optional<User> userOpt = authenticatedUserProvider.getAuthenticatedUser();
        if (userOpt.isEmpty()) {
            return;
        }
        User user = userOpt.get();
        boolean global = user.getRoles() != null && user.getRoles().stream().anyMatch(r ->
                r != null && r.getCode() != null && List.of(
                        "AEA", "SECRETARIA_ACADEMICA", "INFRAESTRUCTURA", "BEDELIA", "HIGIENE_SEGURIDAD", "BIBLIOTECA"
                ).contains(r.getCode().toUpperCase(Locale.ROOT)));
        if (global) {
            return;
        }
        if (user.getUnidadAcademicaId() == null || !user.getUnidadAcademicaId().equals(targetUaId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Acceso denegado al historial de autoevaluación de otra Unidad Académica.");
        }
    }

    private boolean coincideTexto(AutoevaluacionMovimientoJpaEntity m, String q) {
        return contains(m.getResumen(), q)
                || contains(m.getUsuarioNombre(), q)
                || contains(m.getEntidadEtiqueta(), q)
                || contains(m.getTipoEvento(), q)
                || contains(m.getSubseccion(), q)
                || contains(m.getMotivo(), q)
                || contains(m.getValorAnterior(), q)
                || contains(m.getValorNuevo(), q);
    }

    private boolean contains(String field, String q) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(q);
    }

    private String normalizarDimension(String dimension) {
        if (dimension == null || dimension.isBlank()) {
            return "GENERAL";
        }
        String up = dimension.trim().toUpperCase(Locale.ROOT);
        return DIMENSIONES_VALIDAS.contains(up) ? up : "GENERAL";
    }

    private String normalizarOrigen(String origen) {
        if (origen == null || origen.isBlank()) {
            return "MANUAL";
        }
        String up = origen.trim().toUpperCase(Locale.ROOT);
        return ORIGENES_VALIDOS.contains(up) ? up : "MANUAL";
    }

    private String resolverNombreUsuario(User u) {
        if (u.getUsername() != null && !u.getUsername().isBlank()) {
            return u.getUsername();
        }
        return u.getEmail() != null ? u.getEmail() : "Usuario";
    }

    private String resolverRolPrincipal(User u) {
        if (u.getRoles() == null || u.getRoles().isEmpty()) {
            return null;
        }
        return u.getRoles().stream()
                .filter(r -> r != null && r.getCode() != null)
                .map(r -> r.getCode().toUpperCase(Locale.ROOT))
                .sorted()
                .findFirst()
                .orElse(null);
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncate(String value, int maxLen) {
        if (value == null || value.length() <= maxLen) return value;
        return value.substring(0, maxLen);
    }

    private AutoevaluacionMovimientoDto toDto(AutoevaluacionMovimientoJpaEntity e, String carreraNombre) {
        return new AutoevaluacionMovimientoDto(
                e.getId(),
                e.getConvocatoriaId(),
                e.getProcesoId(),
                e.getCarreraId(),
                carreraNombre,
                e.getDimension(),
                e.getSubseccion(),
                e.getTipoEvento(),
                e.getEntidadTipo(),
                e.getEntidadId(),
                e.getEntidadEtiqueta(),
                e.getResumen(),
                e.getValorAnterior(),
                e.getValorNuevo(),
                e.getMotivo(),
                e.getOrigenCambio(),
                e.getUsuarioId(),
                e.getUsuarioNombre(),
                e.getUsuarioRol(),
                e.getCreadoEn()
        );
    }
}
