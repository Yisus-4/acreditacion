package com.undec.acreditacion.infrastructure.persistence.postgres;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpringDataCatalogoTituloTroncalRepository extends JpaRepository<CatalogoTituloTroncalJpaEntity, UUID> {

    List<CatalogoTituloTroncalJpaEntity> findByActivoTrueOrderByDenominacionAsc();

    List<CatalogoTituloTroncalJpaEntity> findAllByOrderByDenominacionAsc();

    boolean existsByCodigoIgnoreCase(String codigo);

    boolean existsByDenominacionIgnoreCase(String denominacion);
}
