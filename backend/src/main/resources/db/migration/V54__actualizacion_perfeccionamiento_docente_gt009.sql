-- =====================================================================
-- V54: Módulo GT-009 Actualización y Perfeccionamiento Docente (A3 §2)
-- =====================================================================

CREATE TABLE IF NOT EXISTS actualizacion_perfeccionamiento_docente (
    id                              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    denominacion                    VARCHAR(255)  NOT NULL,
    tipo_actividad                  VARCHAR(60)   NOT NULL,
    anio                            INTEGER       NOT NULL,
    fecha_inicio                    DATE          NULL,
    fecha_fin                       DATE          NULL,
    carga_horaria                   INTEGER       NULL,
    institucion_organizadora        VARCHAR(255)  NULL,
    departamento_academico_id       UUID          NULL REFERENCES departamento_academico(id),
    resolucion_aprobacion           VARCHAR(150)  NULL,
    cantidad_docentes_participantes INTEGER       NULL,
    destinatarios                   TEXT          NULL,
    objetivos                       TEXT          NULL,
    observaciones                   TEXT          NULL,
    activo                          BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en                       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    actualizado_en                  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_actualizacion_docente_tipo
        CHECK (tipo_actividad IN ('POSGRADO', 'CURSO', 'TALLER', 'CONGRESO', 'ESTANCIA', 'OTRO')),
    CONSTRAINT chk_actualizacion_docente_anio
        CHECK (anio >= 1950 AND anio <= 2100)
);

CREATE INDEX IF NOT EXISTS idx_act_doc_anio
    ON actualizacion_perfeccionamiento_docente (anio DESC);

CREATE INDEX IF NOT EXISTS idx_act_doc_tipo
    ON actualizacion_perfeccionamiento_docente (tipo_actividad);

CREATE INDEX IF NOT EXISTS idx_act_doc_activo
    ON actualizacion_perfeccionamiento_docente (activo);

CREATE INDEX IF NOT EXISTS idx_act_doc_depto
    ON actualizacion_perfeccionamiento_docente (departamento_academico_id);
