-- =============================================================================
-- V57__estandares_anexos_ccb_formas_evaluacion_y_grupos_practica.sql
-- Implementa los 4 anexos CONEAU en Estándares de Carrera:
--   2.1 Contenidos Curriculares Básicos (estandar_ccb_grupo, estandar_ccb_item)
--   2.2 Formas de evaluación reutilizables por ítem (estandar_forma_evaluacion_22)
--   2.3 Duración mínima en años y espejo automático 2.1 -> estandar_area_carga_horaria (CARGA_TOTAL_311)
--   2.4 Grupos de formación práctica (estandar_practica_grupo_24) e ítems espejo (PRACTICA_312)
-- =============================================================================

-- ----------------------------------------------------------------------------
-- 1. Cabecera en tabla estandar
-- ----------------------------------------------------------------------------
ALTER TABLE estandar
    ADD COLUMN IF NOT EXISTS descripcion TEXT,
    ADD COLUMN IF NOT EXISTS duracion_minima_anios INTEGER,
    ADD COLUMN IF NOT EXISTS ccb_organizados_por_grupos BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS desarrolla_competencias_22 BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS agrupa_competencias_22 BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS practica_distribuida_en_grupos BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_estandar_duracion_minima_anios') THEN
        ALTER TABLE estandar
            ADD CONSTRAINT chk_estandar_duracion_minima_anios
            CHECK (duracion_minima_anios IS NULL OR duracion_minima_anios > 0);
    END IF;
END $$;

-- Backfill: estándares existentes con tipo_seccion_22 = 'NINGUNA' no desarrollan competencias 2.2
UPDATE estandar
SET desarrolla_competencias_22 = FALSE
WHERE tipo_seccion_22 = 'NINGUNA';

-- ----------------------------------------------------------------------------
-- 2. Anexo 2.1 — Contenidos Curriculares Básicos (CCB)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estandar_ccb_grupo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estandar_id UUID NOT NULL REFERENCES estandar(id) ON DELETE CASCADE,
    orden INT NOT NULL,
    codigo VARCHAR(60) NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    horas_minimas_carrera INT,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT uq_estandar_ccb_grupo_codigo UNIQUE (estandar_id, codigo),
    CONSTRAINT chk_estandar_ccb_grupo_horas_min
        CHECK (horas_minimas_carrera IS NULL OR horas_minimas_carrera >= 0)
);

CREATE INDEX IF NOT EXISTS idx_estandar_ccb_grupo_estandar
    ON estandar_ccb_grupo(estandar_id);

CREATE TABLE IF NOT EXISTS estandar_ccb_item (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ccb_grupo_id UUID NOT NULL REFERENCES estandar_ccb_grupo(id) ON DELETE CASCADE,
    orden INT NOT NULL,
    codigo VARCHAR(60),
    titulo TEXT NOT NULL,
    descripcion TEXT
);

CREATE INDEX IF NOT EXISTS idx_estandar_ccb_item_grupo
    ON estandar_ccb_item(ccb_grupo_id);

-- ----------------------------------------------------------------------------
-- 3. Anexo 2.2 — Formas de evaluación reutilizables por ítem
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estandar_forma_evaluacion_22 (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estandar_id UUID NOT NULL REFERENCES estandar(id) ON DELETE CASCADE,
    orden INT NOT NULL,
    codigo VARCHAR(60) NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    descripcion TEXT,

    CONSTRAINT uq_estandar_forma_eval_22_codigo UNIQUE (estandar_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_estandar_forma_eval_22_estandar
    ON estandar_forma_evaluacion_22(estandar_id);

ALTER TABLE estandar_escala_evaluacion
    ADD COLUMN IF NOT EXISTS forma_evaluacion_id UUID REFERENCES estandar_forma_evaluacion_22(id) ON DELETE CASCADE;

ALTER TABLE estandar_escala_evaluacion
    DROP CONSTRAINT IF EXISTS uq_estandar_escala_codigo;

CREATE UNIQUE INDEX IF NOT EXISTS uq_estandar_escala_legacy_codigo
    ON estandar_escala_evaluacion(estandar_id, codigo)
    WHERE forma_evaluacion_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_estandar_escala_forma_codigo
    ON estandar_escala_evaluacion(estandar_id, forma_evaluacion_id, codigo)
    WHERE forma_evaluacion_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_estandar_escala_forma_eval
    ON estandar_escala_evaluacion(forma_evaluacion_id);

ALTER TABLE estandar_item_22
    ADD COLUMN IF NOT EXISTS forma_evaluacion_id UUID REFERENCES estandar_forma_evaluacion_22(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_estandar_item_22_forma_eval
    ON estandar_item_22(forma_evaluacion_id);

-- ----------------------------------------------------------------------------
-- 4. Anexo 2.4 — Grupos de formación práctica (y espejo en estandar_area_carga_horaria)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estandar_practica_grupo_24 (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estandar_id UUID NOT NULL REFERENCES estandar(id) ON DELETE CASCADE,
    orden INT NOT NULL,
    codigo VARCHAR(60) NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT uq_estandar_practica_grupo_24_codigo UNIQUE (estandar_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_estandar_practica_grupo_24_estandar
    ON estandar_practica_grupo_24(estandar_id);

ALTER TABLE estandar_area_carga_horaria
    ADD COLUMN IF NOT EXISTS ccb_grupo_id UUID REFERENCES estandar_ccb_grupo(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS practica_grupo_24_id UUID REFERENCES estandar_practica_grupo_24(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_estandar_area_ccb_grupo
    ON estandar_area_carga_horaria(ccb_grupo_id);

CREATE INDEX IF NOT EXISTS idx_estandar_area_practica_grupo_24
    ON estandar_area_carga_horaria(practica_grupo_24_id);
