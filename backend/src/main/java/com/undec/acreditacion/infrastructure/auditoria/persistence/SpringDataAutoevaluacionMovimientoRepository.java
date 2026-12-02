package com.undec.acreditacion.infrastructure.auditoria.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpringDataAutoevaluacionMovimientoRepository extends JpaRepository<AutoevaluacionMovimientoJpaEntity, UUID> {

    List<AutoevaluacionMovimientoJpaEntity> findByProcesoIdOrderByCreadoEnDesc(UUID procesoId);

    List<AutoevaluacionMovimientoJpaEntity> findByConvocatoriaIdOrderByCreadoEnDesc(UUID convocatoriaId);
}
