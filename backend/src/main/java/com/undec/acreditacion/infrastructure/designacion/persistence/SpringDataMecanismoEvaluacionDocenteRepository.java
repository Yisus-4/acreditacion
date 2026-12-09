package com.undec.acreditacion.infrastructure.designacion.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SpringDataMecanismoEvaluacionDocenteRepository extends JpaRepository<MecanismoEvaluacionDocenteJpaEntity, UUID> {

    List<MecanismoEvaluacionDocenteJpaEntity> findAllByOrderByOrdenAscNombreAsc();

    List<MecanismoEvaluacionDocenteJpaEntity> findByActivoTrueOrderByOrdenAscNombreAsc();

    Optional<MecanismoEvaluacionDocenteJpaEntity> findByCodigoIgnoreCase(String codigo);

    boolean existsByCodigoIgnoreCase(String codigo);
}
