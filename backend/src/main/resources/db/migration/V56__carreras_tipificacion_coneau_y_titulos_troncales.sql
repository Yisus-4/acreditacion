-- =============================================================================
-- V56__carreras_tipificacion_coneau_y_titulos_troncales.sql
-- 1. Catálogo de Títulos Troncales CONEAU
-- 2. Tipificación CONEAU en tabla carrera y flexibilización de nivel
-- 3. Backfill de tipo_carrera y sincronización con nivel
-- =============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabla catalogo_titulo_troncal
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS catalogo_titulo_troncal (
    id           UUID         NOT NULL DEFAULT gen_random_uuid(),
    codigo       VARCHAR(60)  NOT NULL,
    denominacion VARCHAR(255) NOT NULL,
    activo       BOOLEAN      NOT NULL DEFAULT TRUE,

    CONSTRAINT pk_catalogo_titulo_troncal PRIMARY KEY (id),
    CONSTRAINT uq_catalogo_titulo_troncal_codigo UNIQUE (codigo)
);

INSERT INTO catalogo_titulo_troncal (codigo, denominacion, activo) VALUES
    ('ING_SISTEMAS', 'Ingeniero en Sistemas', TRUE),
    ('ING_AGRONOMO', 'Ingeniero Agrónomo', TRUE),
    ('ABOGADO', 'Abogado', TRUE),
    ('CONTADOR_PUBLICO', 'Contador Público', TRUE),
    ('LIC_ECONOMIA', 'Licenciado en Economía', TRUE),
    ('LIC_ENFERMERIA', 'Licenciado en Enfermería', TRUE),
    ('LIC_ENOLOGIA', 'Licenciado en Enología', TRUE),
    ('LIC_COMUNICACION_SOCIAL', 'Licenciado en Comunicación Social', TRUE),
    ('PROFESORADO_UNIVERSITARIO', 'Profesorado Universitario', TRUE),
    ('TECNICO_UNIVERSITARIO', 'Técnico Universitario', TRUE),
    ('OTROS', 'Otros', TRUE)
ON CONFLICT (codigo) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Columnas CONEAU en tabla carrera
-- ----------------------------------------------------------------------------
ALTER TABLE carrera
    ADD COLUMN IF NOT EXISTS unidad_academica_coneau_id UUID REFERENCES unidad_academica_coneau(id),
    ADD COLUMN IF NOT EXISTS duracion_meses INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tipo_carrera VARCHAR(40) NOT NULL DEFAULT 'GRADO',
    ADD COLUMN IF NOT EXISTS titulo_troncal_id UUID REFERENCES catalogo_titulo_troncal(id),
    ADD COLUMN IF NOT EXISTS titulo_intermedio VARCHAR(255),
    ADD COLUMN IF NOT EXISTS nro_resolucion_ministerial VARCHAR(120),
    ADD COLUMN IF NOT EXISTS anio_creacion INTEGER,
    ADD COLUMN IF NOT EXISTS anio_inicio INTEGER;

-- ----------------------------------------------------------------------------
-- 3. Remover CHECK legacy que restringía carrera.nivel estrictamente a 'GRADO'
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_conname TEXT;
BEGIN
    FOR v_conname IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'carrera'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) ILIKE '%nivel%'
    LOOP
        EXECUTE format('ALTER TABLE carrera DROP CONSTRAINT %I', v_conname);
    END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Backfill de tipo_carrera y sincronización con nivel
-- ----------------------------------------------------------------------------
UPDATE carrera
SET tipo_carrera = CASE
        WHEN UPPER(NULLIF(TRIM(nivel), '')) IN ('PREGRADO', 'TERCIARIO', 'GRADO', 'ESPECIALIZACION', 'MAESTRIA', 'DOCTORADO')
            THEN UPPER(TRIM(nivel))
        ELSE 'GRADO'
    END;

UPDATE carrera
SET nivel = tipo_carrera
WHERE nivel IS DISTINCT FROM tipo_carrera;

UPDATE carrera
SET duracion_meses = 0
WHERE duracion_meses IS NULL;

-- ----------------------------------------------------------------------------
-- 5. Constraints e índices CONEAU
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_carrera_tipo_carrera') THEN
        ALTER TABLE carrera
            ADD CONSTRAINT chk_carrera_tipo_carrera
            CHECK (tipo_carrera IN ('PREGRADO', 'TERCIARIO', 'GRADO', 'ESPECIALIZACION', 'MAESTRIA', 'DOCTORADO'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_carrera_nivel_coneau') THEN
        ALTER TABLE carrera
            ADD CONSTRAINT chk_carrera_nivel_coneau
            CHECK (nivel IN ('PREGRADO', 'TERCIARIO', 'GRADO', 'ESPECIALIZACION', 'MAESTRIA', 'DOCTORADO'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_carrera_duracion_meses') THEN
        ALTER TABLE carrera
            ADD CONSTRAINT chk_carrera_duracion_meses
            CHECK (duracion_meses IS NULL OR (duracion_meses >= 0 AND duracion_meses <= 11));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_carrera_anios_coherencia') THEN
        ALTER TABLE carrera
            ADD CONSTRAINT chk_carrera_anios_coherencia
            CHECK (anio_creacion IS NULL OR anio_inicio IS NULL OR anio_inicio >= anio_creacion);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_carrera_unidad_academica_coneau_id ON carrera (unidad_academica_coneau_id);
CREATE INDEX IF NOT EXISTS ix_carrera_titulo_troncal_id ON carrera (titulo_troncal_id);
