# Stage 1: Build Angular SPA
FROM node:22-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm@11.9.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Stage 2: Caddy con HTTPS automático (Let's Encrypt) + reverse proxy /api
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/dist/frontend/browser /usr/share/caddy

EXPOSE 80 443
