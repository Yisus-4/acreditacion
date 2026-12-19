package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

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
@Table(name = "ambito_practica_actividad_maestra")
public class AmbitoPracticaActividadMaestraJpaEntity {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ambito_practica_id", nullable = false)
    private AmbitoPracticaJpaEntity ambitoPractica;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "actividad_curricular_id", nullable = false)
    private ActividadCurricularPlanJpaEntity actividadCurricular;

    @Column(name = "observaciones", columnDefinition = "TEXT")
    private String observaciones;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn = Instant.now();

    public AmbitoPracticaActividadMaestraJpaEntity() {
    }

    public AmbitoPracticaActividadMaestraJpaEntity(
            UUID id,
            AmbitoPracticaJpaEntity ambitoPractica,
            ActividadCurricularPlanJpaEntity actividadCurricular,
            String observaciones
    ) {
        this.id = id != null ? id : UUID.randomUUID();
        this.ambitoPractica = ambitoPractica;
        this.actividadCurricular = actividadCurricular;
        this.observaciones = observaciones;
        this.creadoEn = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public AmbitoPracticaJpaEntity getAmbitoPractica() {
        return ambitoPractica;
    }

    public void setAmbitoPractica(AmbitoPracticaJpaEntity ambitoPractica) {
        this.ambitoPractica = ambitoPractica;
    }

    public ActividadCurricularPlanJpaEntity getActividadCurricular() {
        return actividadCurricular;
    }

    public void setActividadCurricular(ActividadCurricularPlanJpaEntity actividadCurricular) {
        this.actividadCurricular = actividadCurricular;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AmbitoPracticaActividadMaestraJpaEntity that)) return false;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
