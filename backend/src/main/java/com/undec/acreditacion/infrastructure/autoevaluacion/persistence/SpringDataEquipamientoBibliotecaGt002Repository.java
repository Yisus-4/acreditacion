package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataEquipamientoBibliotecaGt002Repository
        extends JpaRepository<EquipamientoBibliotecaGt002JpaEntity, UUID> {

    @Query("SELECT e FROM EquipamientoBibliotecaGt002JpaEntity e " +
           "LEFT JOIN FETCH e.sede s " +
           "LEFT JOIN FETCH e.espacioFisico ef " +
           "WHERE e.esMaestro = true AND e.activo = true " +
           "AND (CAST(:tipo AS string) IS NULL OR UPPER(e.tipoRecurso) = UPPER(CAST(:tipo AS string))) " +
           "AND (CAST(:q AS string) IS NULL OR " +
           "     LOWER(e.denominacion) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(e.descripcion, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(e.responsableArea, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%'))) " +
           "ORDER BY e.tipoRecurso ASC, e.denominacion ASC")
    List<EquipamientoBibliotecaGt002JpaEntity> buscarMaestros(
            @Param("tipo") String tipo,
            @Param("q") String q
    );

    @Query("SELECT e FROM EquipamientoBibliotecaGt002JpaEntity e " +
           "LEFT JOIN FETCH e.sede s " +
           "LEFT JOIN FETCH e.espacioFisico ef " +
           "WHERE e.procesoId = :procesoId AND e.activo = true " +
           "AND (CAST(:tipo AS string) IS NULL OR UPPER(e.tipoRecurso) = UPPER(CAST(:tipo AS string))) " +
           "AND (CAST(:q AS string) IS NULL OR " +
           "     LOWER(e.denominacion) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(e.descripcion, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')) OR " +
           "     LOWER(COALESCE(e.responsableArea, '')) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%'))) " +
           "ORDER BY e.tipoRecurso ASC, e.denominacion ASC")
    List<EquipamientoBibliotecaGt002JpaEntity> buscarPorProceso(
            @Param("procesoId") UUID procesoId,
            @Param("tipo") String tipo,
            @Param("q") String q
    );
}
