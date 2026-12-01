package com.undec.acreditacion.infrastructure.auditoria.persistence;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "convocatoria_movimiento")
public class ConvocatoriaMovimientoJpaEntity {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "convocatoria_id")
    private UUID convocatoriaId;

    @Column(name = "proceso_id")
    private UUID procesoId;

    @Column(name = "actividad_id")
    private UUID actividadId;

    @Column(name = "etapa", length = 40, nullable = false)
    private String etapa;

    @Column(name = "entidad_tipo", length = 60, nullable = false)
    private String entidadTipo;

    @Column(name = "entidad_id")
    private UUID entidadId;

    @Column(name = "tipo_evento", length = 60, nullable = false)
    private String tipoEvento;

    @Column(name = "resumen", length = 400, nullable = false)
    private String resumen;

    @Column(name = "estado_anterior", length = 80)
    private String estadoAnterior;

    @Column(name = "estado_nuevo", length = 80)
    private String estadoNuevo;

    @Column(name = "motivo", columnDefinition = "TEXT")
    private String motivo;

    @Column(name = "detalle", columnDefinition = "TEXT")
    private String detalle;

    @Column(name = "usuario_id")
    private UUID usuarioId;

    @Column(name = "usuario_nombre", length = 240, nullable = false)
    private String usuarioNombre;

    @Column(name = "usuario_rol", length = 80)
    private String usuarioRol;

    @Column(name = "ocurrido_en", nullable = false)
    private Instant ocurridoEn;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getConvocatoriaId() { return convocatoriaId; }
    public void setConvocatoriaId(UUID convocatoriaId) { this.convocatoriaId = convocatoriaId; }

    public UUID getProcesoId() { return procesoId; }
    public void setProcesoId(UUID procesoId) { this.procesoId = procesoId; }

    public UUID getActividadId() { return actividadId; }
    public void setActividadId(UUID actividadId) { this.actividadId = actividadId; }

    public String getEtapa() { return etapa; }
    public void setEtapa(String etapa) { this.etapa = etapa; }

    public String getEntidadTipo() { return entidadTipo; }
    public void setEntidadTipo(String entidadTipo) { this.entidadTipo = entidadTipo; }

    public UUID getEntidadId() { return entidadId; }
    public void setEntidadId(UUID entidadId) { this.entidadId = entidadId; }

    public String getTipoEvento() { return tipoEvento; }
    public void setTipoEvento(String tipoEvento) { this.tipoEvento = tipoEvento; }

    public String getResumen() { return resumen; }
    public void setResumen(String resumen) { this.resumen = resumen; }

    public String getEstadoAnterior() { return estadoAnterior; }
    public void setEstadoAnterior(String estadoAnterior) { this.estadoAnterior = estadoAnterior; }

    public String getEstadoNuevo() { return estadoNuevo; }
    public void setEstadoNuevo(String estadoNuevo) { this.estadoNuevo = estadoNuevo; }

    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }

    public String getDetalle() { return detalle; }
    public void setDetalle(String detalle) { this.detalle = detalle; }

    public UUID getUsuarioId() { return usuarioId; }
    public void setUsuarioId(UUID usuarioId) { this.usuarioId = usuarioId; }

    public String getUsuarioNombre() { return usuarioNombre; }
    public void setUsuarioNombre(String usuarioNombre) { this.usuarioNombre = usuarioNombre; }

    public String getUsuarioRol() { return usuarioRol; }
    public void setUsuarioRol(String usuarioRol) { this.usuarioRol = usuarioRol; }

    public Instant getOcurridoEn() { return ocurridoEn; }
    public void setOcurridoEn(Instant ocurridoEn) { this.ocurridoEn = ocurridoEn; }
}
