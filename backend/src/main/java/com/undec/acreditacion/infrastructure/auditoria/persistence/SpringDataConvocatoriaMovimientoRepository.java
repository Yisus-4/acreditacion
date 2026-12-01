package com.undec.acreditacion.infrastructure.auditoria.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpringDataConvocatoriaMovimientoRepository extends JpaRepository<ConvocatoriaMovimientoJpaEntity, UUID> {

    List<ConvocatoriaMovimientoJpaEntity> findByConvocatoriaIdOrderByOcurridoEnDesc(UUID convocatoriaId);

    List<ConvocatoriaMovimientoJpaEntity> findByProcesoIdOrderByOcurridoEnDesc(UUID procesoId);

    List<ConvocatoriaMovimientoJpaEntity> findByActividadIdOrderByOcurridoEnDesc(UUID actividadId);
}
