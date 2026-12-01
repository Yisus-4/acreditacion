#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="$(cd "$(dirname "$0")" && pwd)/.env"

if [ -f "$ENV_FILE" ]; then
  echo "Ya existe $ENV_FILE. Si querés regenerarlo, borralo primero: rm $ENV_FILE"
  exit 1
fi

# Detectar IP externa de GCP automáticamente (si corre en Compute Engine)
EXTERNAL_IP=$(curl -sf -H "Metadata-Flavor: Google" \
  http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip || true)

if [ -z "$EXTERNAL_IP" ]; then
  read -rp "Ingresá la IP externa (ej. 34.66.74.84): " EXTERNAL_IP
fi

DEFAULT_DOMAIN="acreditacion-undec.${EXTERNAL_IP//./-}.nip.io"
APP_DOMAIN="${1:-$DEFAULT_DOMAIN}"

POSTGRES_USER="acr_db_$(openssl rand -hex 4)"
POSTGRES_PASSWORD="$(openssl rand -base64 32 | tr -dc 'A-Za-z0-9' | head -c 32)"
MINIO_ROOT_USER="acr_s3_$(openssl rand -hex 4)"
MINIO_ROOT_PASSWORD="$(openssl rand -base64 32 | tr -dc 'A-Za-z0-9' | head -c 32)"
JWT_SECRET="$(openssl rand -hex 48)"
ADMIN_INITIAL_EMAIL="admin@undec.edu.ar"
ADMIN_INITIAL_PASSWORD="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 20)"

cat > "$ENV_FILE" <<EOF
APP_DOMAIN=${APP_DOMAIN}

POSTGRES_DB=acreditacion
POSTGRES_USER=${POSTGRES_USER}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

MINIO_ROOT_USER=${MINIO_ROOT_USER}
MINIO_ROOT_PASSWORD=${MINIO_ROOT_PASSWORD}
MINIO_BUCKET=instituciones-logos

JWT_SECRET=${JWT_SECRET}
JWT_EXPIRATION_MS=3600000

ADMIN_INITIAL_EMAIL=${ADMIN_INITIAL_EMAIL}
ADMIN_INITIAL_PASSWORD=${ADMIN_INITIAL_PASSWORD}

CORS_ALLOWED_ORIGINS=https://${APP_DOMAIN}
EOF

chmod 600 "$ENV_FILE"

echo "============================================================"
echo " Archivo $ENV_FILE generado con claves aleatorias seguras."
echo " Permisos restringidos: chmod 600"
echo "============================================================"
echo " URL del sistema:      https://${APP_DOMAIN}"
echo " Admin inicial email:  ${ADMIN_INITIAL_EMAIL}"
echo " Admin inicial clave:  ${ADMIN_INITIAL_PASSWORD}"
echo "============================================================"
echo " Guardá la clave de admin en un lugar seguro."
