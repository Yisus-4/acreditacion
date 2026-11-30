package com.undec.acreditacion.infrastructure.designacion.persistence;

import com.undec.acreditacion.domain.entities.ModalidadParticipacionDocente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface SpringDataSolicitudAsignacionCurricularRepository extends JpaRepository<SolicitudAsignacionCurricularJpaEntity, UUID> {

    List<SolicitudAsignacionCurricularJpaEntity> findByDesignacionIdOrderByCreadoEnAsc(UUID designacionId);

    List<SolicitudAsignacionCurricularJpaEntity> findByDesignacionIdInOrderByCreadoEnAsc(Collection<UUID> designacionIds);

    boolean existsByDesignacionIdAndActividadCurricularIdAndModalidadParticipacion(
            UUID designacionId,
            UUID actividadCurricularId,
            ModalidadParticipacionDocente modalidadParticipacion
    );

    @Query("""
            SELECT a FROM SolicitudAsignacionCurricularJpaEntity a
            WHERE a.carrera.id = :carreraId
              AND a.designacion.solicitud.periodoAcademico.id = :periodoId
              AND a.designacion.estadoItem <> com.undec.acreditacion.domain.entities.EstadoItemDesignacion.EXCLUIDO
              AND NOT EXISTS (
                  SELECT 1 FROM SolicitudDocenteDesignacionJpaEntity r
                  WHERE r.designacionOrigenId = a.designacion.id
                    AND r.solicitud.periodoAcademico.id = :periodoId
                    AND r.estadoItem <> com.undec.acreditacion.domain.entities.EstadoItemDesignacion.EXCLUIDO
              )
            ORDER BY CASE
                WHEN a.designacion.solicitud.estado = com.undec.acreditacion.domain.entities.EstadoSolicitudDesignacion.APROBADA THEN 0
                WHEN a.designacion.solicitud.estado = com.undec.acreditacion.domain.entities.EstadoSolicitudDesignacion.PRESENTADA_SGA THEN 1
                ELSE 2 END ASC,
                a.creadoEn ASC
            """)
    List<SolicitudAsignacionCurricularJpaEntity> findVigentesByCarreraIdAndPeriodoId(
            @Param("carreraId") UUID carreraId,
            @Param("periodoId") UUID periodoId
    );
}
