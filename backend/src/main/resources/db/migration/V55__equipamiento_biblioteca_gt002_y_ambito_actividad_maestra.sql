-- =====================================================================
-- V55: Equipamiento Didáctico / Centros de Documentación (GT-002)
--      y tabla de vínculo maestro Ámbito de Práctica <-> Asignaturas
-- =====================================================================

CREATE TABLE IF NOT EXISTS equipamiento_biblioteca_gt002 (
    id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    denominacion            VARCHAR(255)  NOT NULL,
    tipo_recurso            VARCHAR(60)   NOT NULL,
    sede_id                 UUID          NULL REFERENCES sede_localizacion(id),
    espacio_fisico_id       UUID          NULL REFERENCES espacio_fisico(id),
    cantidad                INTEGER       NULL,
    volumenes_titulos       INTEGER       NULL,
    descripcion             TEXT          NULL,
    disponibilidad_horaria  VARCHAR(150)  NULL,
    estado_operativo        VARCHAR(60)   NULL DEFAULT 'OPERATIVO',
    responsable_area        VARCHAR(150)  NULL,
    observaciones           TEXT          NULL,
    es_maestro              BOOLEAN       NOT NULL DEFAULT TRUE,
    proceso_id              UUID          NULL,
    activo                  BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en               TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    actualizado_en          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_equipamiento_gt002_tipo_recurso
        CHECK (tipo_recurso IN (
            'EQUIPAMIENTO_DIDACTICO',
            'CENTRO_DOCUMENTACION',
            'RECURSO_INFORMATICO',
            'BASE_DATOS_BIBLIOGRAFICA'
        ))
);

CREATE INDEX IF NOT EXISTS idx_equip_gt002_tipo
    ON equipamiento_biblioteca_gt002 (tipo_recurso);

CREATE INDEX IF NOT EXISTS idx_equip_gt002_maestro_activo
    ON equipamiento_biblioteca_gt002 (es_maestro, activo);

CREATE INDEX IF NOT EXISTS idx_equip_gt002_proceso
    ON equipamiento_biblioteca_gt002 (proceso_id);

CREATE TABLE IF NOT EXISTS ambito_practica_actividad_maestra (
    id                       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    ambito_practica_id       UUID         NOT NULL REFERENCES ambito_practica(id) ON DELETE CASCADE,
    actividad_curricular_id  UUID         NOT NULL REFERENCES actividad_curricular_plan(id) ON DELETE CASCADE,
    observaciones            TEXT         NULL,
    creado_en                TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ambito_actividad_maestra
        UNIQUE (ambito_practica_id, actividad_curricular_id)
);

CREATE INDEX IF NOT EXISTS idx_ambito_act_maestra_ambito
    ON ambito_practica_actividad_maestra (ambito_practica_id);

CREATE INDEX IF NOT EXISTS idx_ambito_act_maestra_actividad
    ON ambito_practica_actividad_maestra (actividad_curricular_id);
