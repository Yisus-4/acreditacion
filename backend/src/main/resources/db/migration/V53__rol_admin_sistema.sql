-- =============================================================================
-- V53__rol_admin_sistema.sql
-- Crea el rol técnico ADMIN_SISTEMA (Administrador del Sistema) para separar
-- la administración técnica/destructiva (eliminar, cancelar convocatorias,
-- reiniciar procesos) de la administración funcional del proceso (AEA).
-- =============================================================================

INSERT INTO rol (codigo, nombre, descripcion, es_sistema, activo)
VALUES (
    'ADMIN_SISTEMA',
    'Administrador del Sistema',
    'Administración técnica total del sistema: gestión integral, cancelación de convocatorias (soft delete), eliminación de registros y reinicio de procesos.',
    TRUE,
    TRUE
)
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion,
    es_sistema = TRUE,
    activo = TRUE;

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id
FROM rol r
CROSS JOIN permiso p
WHERE r.codigo = 'ADMIN_SISTEMA'
ON CONFLICT DO NOTHING;
