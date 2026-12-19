package com.undec.acreditacion.infrastructure.estandares.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataEstandarPracticaGrupo24Repository extends JpaRepository<EstandarPracticaGrupo24JpaEntity, UUID> {

    List<EstandarPracticaGrupo24JpaEntity> findByEstandarIdOrderByOrdenAsc(UUID estandarId);

    void deleteByEstandarId(UUID estandarId);
}
