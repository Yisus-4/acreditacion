package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataAmbitoPracticaActividadMaestraRepository
        extends JpaRepository<AmbitoPracticaActividadMaestraJpaEntity, UUID> {

    List<AmbitoPracticaActividadMaestraJpaEntity> findByAmbitoPracticaId(UUID ambitoPracticaId);

    void deleteByAmbitoPracticaId(UUID ambitoPracticaId);

    @Query("SELECT m.ambitoPractica FROM AmbitoPracticaActividadMaestraJpaEntity m " +
           "WHERE m.actividadCurricular.id = :actividadCurricularId " +
           "AND m.ambitoPractica.activo = true " +
           "ORDER BY m.ambitoPractica.numeroOrden ASC, m.ambitoPractica.denominacion ASC")
    List<AmbitoPracticaJpaEntity> findAmbitosActivosByActividadCurricularId(
            @Param("actividadCurricularId") UUID actividadCurricularId
    );

    @Query("SELECT m FROM AmbitoPracticaActividadMaestraJpaEntity m " +
           "JOIN FETCH m.ambitoPractica a " +
           "LEFT JOIN FETCH a.inmueble " +
           "WHERE m.actividadCurricular.id IN :actividadCurricularIds " +
           "AND a.activo = true " +
           "ORDER BY a.numeroOrden ASC, a.denominacion ASC")
    List<AmbitoPracticaActividadMaestraJpaEntity> findByActividadCurricularIdIn(
            @Param("actividadCurricularIds") Collection<UUID> actividadCurricularIds
    );
}
