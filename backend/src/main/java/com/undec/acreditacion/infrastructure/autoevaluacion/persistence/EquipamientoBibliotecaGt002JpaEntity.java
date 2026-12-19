package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import com.undec.acreditacion.infrastructure.persistence.postgres.SedeLocalizacionJpaEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "equipamiento_biblioteca_gt002")
public class EquipamientoBibliotecaGt002JpaEntity {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "denominacion", nullable = false, length = 255)
    private String denominacion;

    @Column(name = "tipo_recurso", nullable = false, length = 60)
    private String tipoRecurso;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sede_id")
    private SedeLocalizacionJpaEntity sede;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "espacio_fisico_id")
    private EspacioFisicoJpaEntity espacioFisico;

    @Column(name = "cantidad")
    private Integer cantidad;

    @Column(name = "volumenes_titulos")
    private Integer volumenesTitulos;

    @Column(name = "descripcion", columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "disponibilidad_horaria", length = 150)
    private String disponibilidadHoraria;

    @Column(name = "estado_operativo", length = 60)
    private String estadoOperativo = "OPERATIVO";

    @Column(name = "responsable_area", length = 150)
    private String responsableArea;

    @Column(name = "observaciones", columnDefinition = "TEXT")
    private String observaciones;

    @Column(name = "es_maestro", nullable = false)
    private boolean esMaestro = true;

    @Column(name = "proceso_id")
    private UUID procesoId;

    @Column(name = "activo", nullable = false)
    private boolean activo = true;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn;

    public EquipamientoBibliotecaGt002JpaEntity() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getDenominacion() {
        return denominacion;
    }

    public void setDenominacion(String denominacion) {
        this.denominacion = denominacion;
    }

    public String getTipoRecurso() {
        return tipoRecurso;
    }

    public void setTipoRecurso(String tipoRecurso) {
        this.tipoRecurso = tipoRecurso;
    }

    public SedeLocalizacionJpaEntity getSede() {
        return sede;
    }

    public void setSede(SedeLocalizacionJpaEntity sede) {
        this.sede = sede;
    }

    public EspacioFisicoJpaEntity getEspacioFisico() {
        return espacioFisico;
    }

    public void setEspacioFisico(EspacioFisicoJpaEntity espacioFisico) {
        this.espacioFisico = espacioFisico;
    }

    public Integer getCantidad() {
        return cantidad;
    }

    public void setCantidad(Integer cantidad) {
        this.cantidad = cantidad;
    }

    public Integer getVolumenesTitulos() {
        return volumenesTitulos;
    }

    public void setVolumenesTitulos(Integer volumenesTitulos) {
        this.volumenesTitulos = volumenesTitulos;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getDisponibilidadHoraria() {
        return disponibilidadHoraria;
    }

    public void setDisponibilidadHoraria(String disponibilidadHoraria) {
        this.disponibilidadHoraria = disponibilidadHoraria;
    }

    public String getEstadoOperativo() {
        return estadoOperativo;
    }

    public void setEstadoOperativo(String estadoOperativo) {
        this.estadoOperativo = estadoOperativo;
    }

    public String getResponsableArea() {
        return responsableArea;
    }

    public void setResponsableArea(String responsableArea) {
        this.responsableArea = responsableArea;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }

    public boolean isEsMaestro() {
        return esMaestro;
    }

    public void setEsMaestro(boolean esMaestro) {
        this.esMaestro = esMaestro;
    }

    public UUID getProcesoId() {
        return procesoId;
    }

    public void setProcesoId(UUID procesoId) {
        this.procesoId = procesoId;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof EquipamientoBibliotecaGt002JpaEntity that)) return false;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
