-- =============================================================================
-- V58__planes_estudio_duracion_meses.sql
-- Agrega columna duracion_meses (0..11) a plan_estudio_ft001 (CONEAU FT-001)
-- =============================================================================

ALTER TABLE plan_estudio_ft001
    ADD COLUMN IF NOT EXISTS duracion_meses INTEGER DEFAULT 0;

UPDATE plan_estudio_ft001
SET duracion_meses = 0
WHERE duracion_meses IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_plan_estudio_duracion_meses'
    ) THEN
        ALTER TABLE plan_estudio_ft001
            ADD CONSTRAINT chk_plan_estudio_duracion_meses
            CHECK (duracion_meses IS NULL OR (duracion_meses >= 0 AND duracion_meses <= 11));
    END IF;
END $$;
