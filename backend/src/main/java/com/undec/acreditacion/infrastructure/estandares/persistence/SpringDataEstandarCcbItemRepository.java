package com.undec.acreditacion.infrastructure.estandares.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataEstandarCcbItemRepository extends JpaRepository<EstandarCcbItemJpaEntity, UUID> {

    List<EstandarCcbItemJpaEntity> findByCcbGrupoIdInOrderByOrdenAsc(Collection<UUID> ccbGrupoIds);
}
