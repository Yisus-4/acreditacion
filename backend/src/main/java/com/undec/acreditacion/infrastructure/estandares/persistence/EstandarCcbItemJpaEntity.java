package com.undec.acreditacion.infrastructure.estandares.persistence;

import jakarta.persistence.*;

import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "estandar_ccb_item")
public class EstandarCcbItemJpaEntity {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ccb_grupo_id", nullable = false)
    private EstandarCcbGrupoJpaEntity ccbGrupo;

    @Column(name = "orden", nullable = false)
    private Integer orden;

    @Column(name = "codigo", length = 60)
    private String codigo;

    @Column(name = "titulo", nullable = false, columnDefinition = "TEXT")
    private String titulo;

    @Column(name = "descripcion", columnDefinition = "TEXT")
    private String descripcion;

    public EstandarCcbItemJpaEntity() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public EstandarCcbGrupoJpaEntity getCcbGrupo() {
        return ccbGrupo;
    }

    public void setCcbGrupo(EstandarCcbGrupoJpaEntity ccbGrupo) {
        this.ccbGrupo = ccbGrupo;
    }

    public Integer getOrden() {
        return orden;
    }

    public void setOrden(Integer orden) {
        this.orden = orden;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        EstandarCcbItemJpaEntity that = (EstandarCcbItemJpaEntity) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
