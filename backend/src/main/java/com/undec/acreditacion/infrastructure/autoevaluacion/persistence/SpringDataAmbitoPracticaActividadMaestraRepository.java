package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
