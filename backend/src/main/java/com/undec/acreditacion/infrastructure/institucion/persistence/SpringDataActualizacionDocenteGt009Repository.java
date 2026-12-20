package com.undec.acreditacion.infrastructure.institucion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataActualizacionDocenteGt009Repository
        extends JpaRepository<ActualizacionDocenteGt009JpaEntity, UUID> {

    @Query("SELECT a FROM ActualizacionDocenteGt009JpaEntity a " +
           "LEFT JOIN FETCH a.departamentoAcademico d " +
           "WHERE (:anio IS NULL OR a.anio = :anio) " +
           "AND (CAST(:tipo AS string) IS NULL OR UPPER(a.tipoActividad) = UPPER(CAST(:tipo AS string))) " +
           "AND (CAST(:q AS string) IS NULL OR " +
           "     LOWER(a.denominacion) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(a.institucionOrganizadora, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(a.resolucionAprobacion, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(a.destinatarios, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%'))) " +
           "ORDER BY a.anio DESC, a.denominacion ASC")
    List<ActualizacionDocenteGt009JpaEntity> buscar(
            @Param("anio") Integer anio,
            @Param("tipo") String tipo,
            @Param("q") String q
    );
}
