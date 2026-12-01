package com.undec.acreditacion.infrastructure.auditoria.service;

import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.Convocatoria;
import com.undec.acreditacion.domain.entities.ProcesoAcreditacion;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.ConvocatoriaEscuelaRepositoryPort;
import com.undec.acreditacion.domain.ports.ProcesoAcreditacionRepositoryPort;
import com.undec.acreditacion.infrastructure.auditoria.dto.ConvocatoriaMovimientoDto;
import com.undec.acreditacion.infrastructure.auditoria.persistence.ConvocatoriaMovimientoJpaEntity;
import com.undec.acreditacion.infrastructure.auditoria.persistence.SpringDataConvocatoriaMovimientoRepository;
import com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class ConvocatoriaMovimientoService {

    private static final Logger log = LoggerFactory.getLogger(ConvocatoriaMovimientoService.class);

    private final SpringDataConvocatoriaMovimientoRepository movimientoRepository;
    private final ConvocatoriaEscuelaRepositoryPort convocatoriaEscuelaRepository;
    private final ProcesoAcreditacionRepositoryPort procesoRepository;
    private final CarreraRepositoryPort carreraRepository;
    private final AuthenticatedUserProvider authenticatedUserProvider;

    public ConvocatoriaMovimientoService(
            SpringDataConvocatoriaMovimientoRepository movimientoRepository,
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
            UUID convocatoriaId,
            UUID procesoId,
            UUID actividadId,
            String etapa,
            String entidadTipo,
            UUID entidadId,
            String tipoEvento,
            String resumen,
            String estadoAnterior,
            String estadoNuevo,
            String motivo,
            String detalle
    ) {
        try {
            UUID resolvedConvocatoriaId = convocatoriaId;
            if (resolvedConvocatoriaId == null && procesoId != null && convocatoriaEscuelaRepository != null) {
                resolvedConvocatoriaId = convocatoriaEscuelaRepository.findByProcesoId(procesoId)
                        .map(Convocatoria::getId)
                        .orElse(null);
            }
            if (resolvedConvocatoriaId == null && procesoId == null) {
                return;
            }

            Optional<User> userOpt = authenticatedUserProvider != null
                    ? authenticatedUserProvider.getAuthenticatedUser()
                    : Optional.empty();

            ConvocatoriaMovimientoJpaEntity entity = new ConvocatoriaMovimientoJpaEntity();
            entity.setId(UUID.randomUUID());
            entity.setConvocatoriaId(resolvedConvocatoriaId);
            entity.setProcesoId(procesoId);
            entity.setActividadId(actividadId);
            entity.setEtapa(etapa != null ? etapa : "CONVOCATORIA");
            entity.setEntidadTipo(entidadTipo != null ? entidadTipo : "CONVOCATORIA");
            entity.setEntidadId(entidadId);
            entity.setTipoEvento(tipoEvento != null ? tipoEvento : "MOVIMIENTO");
            entity.setResumen(resumen != null && resumen.length() > 395 ? resumen.substring(0, 395) : (resumen != null ? resumen : tipoEvento));
            entity.setEstadoAnterior(estadoAnterior);
            entity.setEstadoNuevo(estadoNuevo);
            entity.setMotivo(trimOrNull(motivo));
            entity.setDetalle(trimOrNull(detalle));
            entity.setUsuarioId(userOpt.map(User::getId).orElse(null));
            entity.setUsuarioNombre(userOpt.map(this::resolverNombreUsuario).orElse("Sistema"));
            entity.setUsuarioRol(userOpt.map(this::resolverRolPrincipal).orElse(null));
            entity.setOcurridoEn(Instant.now());

            movimientoRepository.save(entity);
        } catch (Exception ex) {
            log.warn("No se pudo registrar movimiento de convocatoria ({}): {}", tipoEvento, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<ConvocatoriaMovimientoDto> listarPorConvocatoriaOProceso(UUID id, String etapa, UUID filtroProcesoId, String query) {
        Optional<Convocatoria> convOpt = convocatoriaEscuelaRepository.findById(id);
        List<ConvocatoriaMovimientoJpaEntity> raw;
        if (convOpt.isPresent()) {
            validarAccesoEscuela(convOpt.get().getUnidadAcademicaId());
            raw = movimientoRepository.findByConvocatoriaIdOrderByOcurridoEnDesc(id);
        } else {
            ProcesoAcreditacion proceso = procesoRepository.findById(id).orElse(null);
            if (proceso != null && carreraRepository != null) {
                carreraRepository.findById(proceso.getCarreraId())
                        .map(Carrera::getUnidadAcademicaId)
                        .ifPresent(this::validarAccesoEscuela);
            }
            raw = movimientoRepository.findByProcesoIdOrderByOcurridoEnDesc(id);
        }

        String etapaNorm = etapa != null && !etapa.isBlank() ? etapa.trim().toUpperCase(Locale.ROOT) : null;
        String qNorm = query != null && !query.isBlank() ? query.trim().toLowerCase(Locale.ROOT) : null;

        return raw.stream()
                .filter(m -> etapaNorm == null || etapaNorm.equalsIgnoreCase(m.getEtapa()))
                .filter(m -> filtroProcesoId == null || filtroProcesoId.equals(m.getProcesoId()))
                .filter(m -> qNorm == null || coincideTexto(m, qNorm))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConvocatoriaMovimientoDto> listarPorActividad(UUID actividadId) {
        return movimientoRepository.findByActividadIdOrderByOcurridoEnDesc(actividadId).stream()
                .map(this::toDto)
                .toList();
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acceso denegado a los movimientos de otra Unidad Académica.");
        }
    }

    private boolean coincideTexto(ConvocatoriaMovimientoJpaEntity m, String q) {
        return (m.getResumen() != null && m.getResumen().toLowerCase(Locale.ROOT).contains(q))
                || (m.getUsuarioNombre() != null && m.getUsuarioNombre().toLowerCase(Locale.ROOT).contains(q))
                || (m.getMotivo() != null && m.getMotivo().toLowerCase(Locale.ROOT).contains(q))
                || (m.getDetalle() != null && m.getDetalle().toLowerCase(Locale.ROOT).contains(q))
                || (m.getTipoEvento() != null && m.getTipoEvento().toLowerCase(Locale.ROOT).contains(q));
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
        return u.getRoles().iterator().next().getCode();
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }

    private ConvocatoriaMovimientoDto toDto(ConvocatoriaMovimientoJpaEntity e) {
        return new ConvocatoriaMovimientoDto(
                e.getId(),
                e.getConvocatoriaId(),
                e.getProcesoId(),
                e.getActividadId(),
                e.getEtapa(),
                e.getEntidadTipo(),
                e.getEntidadId(),
                e.getTipoEvento(),
                e.getResumen(),
                e.getEstadoAnterior(),
                e.getEstadoNuevo(),
                e.getMotivo(),
                e.getDetalle(),
                e.getUsuarioId(),
                e.getUsuarioNombre(),
                e.getUsuarioRol(),
                e.getOcurridoEn()
        );
    }
}
