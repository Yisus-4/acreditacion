-- =====================================================================
-- V51: Registro de Movimientos y Auditoría para Convocatorias / Plan de
--      Trabajo y Autoevaluación Institucional (UNdeC)
-- =====================================================================

CREATE TABLE IF NOT EXISTS convocatoria_movimiento (
    id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    convocatoria_id    UUID         NULL REFERENCES convocatoria(id) ON DELETE CASCADE,
    proceso_id         UUID         NULL REFERENCES proceso_acreditacion(id) ON DELETE CASCADE,
    actividad_id       UUID         NULL REFERENCES actividad_plan_trabajo(id) ON DELETE SET NULL,
    etapa              VARCHAR(40)  NOT NULL,
    entidad_tipo       VARCHAR(60)  NOT NULL,
    entidad_id         UUID         NULL,
    tipo_evento        VARCHAR(60)  NOT NULL,
    resumen            VARCHAR(400) NOT NULL,
    estado_anterior    VARCHAR(80)  NULL,
    estado_nuevo       VARCHAR(80)  NULL,
    motivo             TEXT         NULL,
    detalle            TEXT         NULL,
    usuario_id         UUID         NULL REFERENCES usuario(id) ON DELETE SET NULL,
    usuario_nombre     VARCHAR(240) NOT NULL,
    usuario_rol        VARCHAR(80)  NULL,
    ocurrido_en        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_conv_mov_alcance CHECK (convocatoria_id IS NOT NULL OR proceso_id IS NOT NULL),
    CONSTRAINT chk_conv_mov_etapa CHECK (etapa IN (
        'CONVOCATORIA',
        'FORMALIZACION',
        'NORMATIVA',
        'PLAN_TRABAJO',
        'COMISION_AUTOEVALUACION',
        'USUARIOS_ATENEA',
        'SEGUIMIENTO'
    ))
);

CREATE INDEX IF NOT EXISTS idx_conv_mov_convocatoria
    ON convocatoria_movimiento(convocatoria_id, ocurrido_en DESC);

CREATE INDEX IF NOT EXISTS idx_conv_mov_proceso
    ON convocatoria_movimiento(proceso_id, ocurrido_en DESC);

CREATE INDEX IF NOT EXISTS idx_conv_mov_actividad
    ON convocatoria_movimiento(actividad_id, ocurrido_en DESC)
    WHERE actividad_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS autoevaluacion_movimiento (
    id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    convocatoria_id    UUID         NULL REFERENCES convocatoria(id) ON DELETE SET NULL,
    proceso_id         UUID         NOT NULL REFERENCES proceso_acreditacion(id) ON DELETE CASCADE,
    carrera_id         UUID         NULL REFERENCES carrera(id) ON DELETE SET NULL,
    dimension          VARCHAR(40)  NOT NULL,
    subseccion         VARCHAR(60)  NULL,
    tipo_evento        VARCHAR(60)  NOT NULL,
    entidad_tipo       VARCHAR(60)  NULL,
    entidad_id         UUID         NULL,
    entidad_etiqueta   VARCHAR(320) NULL,
    resumen            TEXT         NOT NULL,
    valor_anterior     TEXT         NULL,
    valor_nuevo        TEXT         NULL,
    motivo             TEXT         NULL,
    origen_cambio      VARCHAR(30)  NOT NULL DEFAULT 'MANUAL',
    usuario_id         UUID         NULL REFERENCES usuario(id) ON DELETE SET NULL,
    usuario_nombre     VARCHAR(240) NOT NULL,
    usuario_rol        VARCHAR(80)  NULL,
    creado_en          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_autoeval_mov_dimension CHECK (dimension IN (
        'GENERAL',
        'INFRAESTRUCTURA',
        'AMBITOS_FORMACION',
        'ORGANIZACION_UA',
        'ESTRUCTURA_CURRICULAR',
        'ESTUDIANTES_GRADUADOS',
        'CUERPO_ACADEMICO'
    )),
    CONSTRAINT chk_autoeval_mov_origen CHECK (origen_cambio IN (
        'MANUAL',
        'SINCRONIZACION',
        'AUTOMATICO',
        'PROPAGACION_BIDIRECCIONAL'
    ))
);

CREATE INDEX IF NOT EXISTS idx_autoeval_mov_proceso_fecha
    ON autoevaluacion_movimiento(proceso_id, creado_en DESC);

CREATE INDEX IF NOT EXISTS idx_autoeval_mov_convocatoria_fecha
    ON autoevaluacion_movimiento(convocatoria_id, creado_en DESC);

CREATE INDEX IF NOT EXISTS idx_autoeval_mov_proceso_dim_fecha
    ON autoevaluacion_movimiento(proceso_id, dimension, creado_en DESC);
