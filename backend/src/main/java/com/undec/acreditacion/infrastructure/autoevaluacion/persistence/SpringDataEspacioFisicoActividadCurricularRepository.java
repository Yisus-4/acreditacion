package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataEspacioFisicoActividadCurricularRepository extends JpaRepository<EspacioFisicoActividadCurricularJpaEntity, UUID> {

    List<EspacioFisicoActividadCurricularJpaEntity> findByEspacioFisicoId(UUID espacioFisicoId);

    List<EspacioFisicoActividadCurricularJpaEntity> findByPlanEstudioId(UUID planEstudioId);

    List<EspacioFisicoActividadCurricularJpaEntity> findByActividadCurricularId(UUID actividadCurricularId);

    @Query("SELECT l FROM EspacioFisicoActividadCurricularJpaEntity l " +
           "JOIN FETCH l.espacioFisico e " +
           "LEFT JOIN FETCH e.tipoEspacio " +
           "LEFT JOIN FETCH e.inmueble " +
           "WHERE l.actividadCurricular.id IN :actividadCurricularIds")
    List<EspacioFisicoActividadCurricularJpaEntity> findByActividadCurricularIdIn(
            @Param("actividadCurricularIds") Collection<UUID> actividadCurricularIds
    );

    List<EspacioFisicoActividadCurricularJpaEntity> findByCarreraId(UUID carreraId);

    @org.springframework.transaction.annotation.Transactional
    void deleteByEspacioFisicoId(UUID espacioFisicoId);
}
