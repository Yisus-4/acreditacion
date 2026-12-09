-- =====================================================================
-- V52: Catálogo de Mecanismos de Evaluación Docente (Sección Institución)
-- =====================================================================

CREATE TABLE IF NOT EXISTS mecanismo_evaluacion_docente (
    id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo         VARCHAR(50)  NOT NULL UNIQUE,
    nombre         VARCHAR(150) NOT NULL,
    descripcion    VARCHAR(500) NULL,
    orden          INTEGER      NOT NULL DEFAULT 1,
    activo         BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO mecanismo_evaluacion_docente (id, codigo, nombre, descripcion, orden, activo)
VALUES
    ('a1000001-0000-4000-8000-000000000001', 'CONCURSO_PUBLICO', 'Concurso público de antecedentes y oposición', 'Acceso a cargos regulares mediante jurado evaluador y clase pública.', 1, TRUE),
    ('a1000001-0000-4000-8000-000000000002', 'EVALUACION_PERIODICA', 'Evaluación periódica de desempeño docente', 'Seguimiento institucional periódico de docencia, investigación y extensión.', 2, TRUE),
    ('a1000001-0000-4000-8000-000000000003', 'REVALIDA', 'Reválida / Renovación de designación', 'Instancia de renovación de cargo regular según normativa universitaria vigente.', 3, TRUE),
    ('a1000001-0000-4000-8000-000000000004', 'EVALUACION_ANTECEDENTES', 'Evaluación de antecedentes', 'Selección por antecedentes académicos y profesionales para designaciones interinas o extraordinarias.', 4, TRUE)
ON CONFLICT (codigo) DO NOTHING;
