package com.undec.acreditacion.infrastructure.autoevaluacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataActividadCurricularCatalogoRepository
        extends JpaRepository<ActividadCurricularCatalogoJpaEntity, UUID> {

    List<ActividadCurricularCatalogoJpaEntity> findByActivoTrueOrderByDenominacionAsc();
}
