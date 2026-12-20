-- =====================================================================
-- V59: Catálogo maestro multi-plan de Actividades Curriculares (CONEAU)
--      y situación curricular por plan en actividad_curricular_plan
-- =====================================================================

CREATE TABLE IF NOT EXISTS actividad_curricular_catalogo (
    id                       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo                   VARCHAR(50)   NULL,
    denominacion             VARCHAR(255)  NOT NULL,
    programa_analitico_texto TEXT          NULL,
    activo                   BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en                TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    actualizado_en           TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_act_cur_catalogo_activo
    ON actividad_curricular_catalogo (activo);

CREATE INDEX IF NOT EXISTS idx_act_cur_catalogo_denominacion
    ON actividad_curricular_catalogo (LOWER(denominacion));

ALTER TABLE actividad_curricular_plan
    ADD COLUMN IF NOT EXISTS actividad_catalogo_id UUID REFERENCES actividad_curricular_catalogo(id),
    ADD COLUMN IF NOT EXISTS situacion_curricular VARCHAR(60) DEFAULT 'OBLIGATORIA';

CREATE INDEX IF NOT EXISTS idx_act_cur_plan_catalogo_id
    ON actividad_curricular_plan (actividad_catalogo_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_act_cur_plan_catalogo_plan
    ON actividad_curricular_plan (actividad_catalogo_id, plan_estudio_id)
    WHERE actividad_catalogo_id IS NOT NULL;

-- Backfill seguro e idempotente: crear una entrada de catálogo por cada
-- actividad_curricular_plan maestra aún no enlazada, reutilizando su UUID.
INSERT INTO actividad_curricular_catalogo (
    id, codigo, denominacion, programa_analitico_texto, activo, creado_en, actualizado_en
)
SELECT
    acp.id,
    acp.codigo,
    acp.nombre,
    NULL,
    TRUE,
    COALESCE(acp.creado_en, NOW()),
    NOW()
FROM actividad_curricular_plan acp
INNER JOIN plan_estudio_ft001 p ON p.id = acp.plan_estudio_id
WHERE p.es_maestro = TRUE
  AND acp.actividad_catalogo_id IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM actividad_curricular_catalogo acc WHERE acc.id = acp.id
  );

UPDATE actividad_curricular_plan acp
SET
    actividad_catalogo_id = acp.id,
    situacion_curricular = CASE WHEN acp.es_obligatoria THEN 'OBLIGATORIA' ELSE 'OPTATIVA' END
FROM plan_estudio_ft001 p
WHERE p.id = acp.plan_estudio_id
  AND p.es_maestro = TRUE
  AND acp.actividad_catalogo_id IS NULL
  AND EXISTS (
      SELECT 1 FROM actividad_curricular_catalogo acc WHERE acc.id = acp.id
  );

-- Corregir filas existentes no maestras o previamente creadas con es_obligatoria = FALSE
-- que recibieron el DEFAULT 'OBLIGATORIA' al agregar la columna.
UPDATE actividad_curricular_plan
SET situacion_curricular = 'OPTATIVA'
WHERE es_obligatoria = FALSE
  AND (situacion_curricular IS NULL OR situacion_curricular = 'OBLIGATORIA');

UPDATE actividad_curricular_plan
SET situacion_curricular = 'OBLIGATORIA'
WHERE es_obligatoria = TRUE
  AND (situacion_curricular IS NULL OR TRIM(situacion_curricular) = '');
