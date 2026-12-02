package com.undec.acreditacion.infrastructure.auditoria.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "autoevaluacion_movimiento")
public class AutoevaluacionMovimientoJpaEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "convocatoria_id")
    private UUID convocatoriaId;

    @Column(name = "proceso_id", nullable = false)
    private UUID procesoId;

    @Column(name = "carrera_id")
    private UUID carreraId;

    @Column(name = "dimension", nullable = false, length = 40)
    private String dimension;

    @Column(name = "subseccion", length = 60)
    private String subseccion;

    @Column(name = "tipo_evento", nullable = false, length = 60)
    private String tipoEvento;

    @Column(name = "entidad_tipo", length = 60)
    private String entidadTipo;

    @Column(name = "entidad_id")
    private UUID entidadId;

    @Column(name = "entidad_etiqueta", length = 320)
    private String entidadEtiqueta;

    @Column(name = "resumen", nullable = false, columnDefinition = "TEXT")
    private String resumen;

    @Column(name = "valor_anterior", columnDefinition = "TEXT")
    private String valorAnterior;

    @Column(name = "valor_nuevo", columnDefinition = "TEXT")
    private String valorNuevo;

    @Column(name = "motivo", columnDefinition = "TEXT")
    private String motivo;

    @Column(name = "origen_cambio", nullable = false, length = 30)
    private String origenCambio = "MANUAL";

    @Column(name = "usuario_id")
    private UUID usuarioId;

    @Column(name = "usuario_nombre", nullable = false, length = 240)
    private String usuarioNombre;

    @Column(name = "usuario_rol", length = 80)
    private String usuarioRol;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getConvocatoriaId() { return convocatoriaId; }
    public void setConvocatoriaId(UUID convocatoriaId) { this.convocatoriaId = convocatoriaId; }

    public UUID getProcesoId() { return procesoId; }
    public void setProcesoId(UUID procesoId) { this.procesoId = procesoId; }

    public UUID getCarreraId() { return carreraId; }
    public void setCarreraId(UUID carreraId) { this.carreraId = carreraId; }

    public String getDimension() { return dimension; }
    public void setDimension(String dimension) { this.dimension = dimension; }

    public String getSubseccion() { return subseccion; }
    public void setSubseccion(String subseccion) { this.subseccion = subseccion; }

    public String getTipoEvento() { return tipoEvento; }
    public void setTipoEvento(String tipoEvento) { this.tipoEvento = tipoEvento; }

    public String getEntidadTipo() { return entidadTipo; }
    public void setEntidadTipo(String entidadTipo) { this.entidadTipo = entidadTipo; }

    public UUID getEntidadId() { return entidadId; }
    public void setEntidadId(UUID entidadId) { this.entidadId = entidadId; }

    public String getEntidadEtiqueta() { return entidadEtiqueta; }
    public void setEntidadEtiqueta(String entidadEtiqueta) { this.entidadEtiqueta = entidadEtiqueta; }

    public String getResumen() { return resumen; }
    public void setResumen(String resumen) { this.resumen = resumen; }

    public String getValorAnterior() { return valorAnterior; }
    public void setValorAnterior(String valorAnterior) { this.valorAnterior = valorAnterior; }

    public String getValorNuevo() { return valorNuevo; }
    public void setValorNuevo(String valorNuevo) { this.valorNuevo = valorNuevo; }

    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }

    public String getOrigenCambio() { return origenCambio; }
    public void setOrigenCambio(String origenCambio) { this.origenCambio = origenCambio; }

    public UUID getUsuarioId() { return usuarioId; }
    public void setUsuarioId(UUID usuarioId) { this.usuarioId = usuarioId; }

    public String getUsuarioNombre() { return usuarioNombre; }
    public void setUsuarioNombre(String usuarioNombre) { this.usuarioNombre = usuarioNombre; }

    public String getUsuarioRol() { return usuarioRol; }
    public void setUsuarioRol(String usuarioRol) { this.usuarioRol = usuarioRol; }

    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }
}
