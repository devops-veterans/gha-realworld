#!/usr/bin/env bash
# Se ejecuta EN LA VPS (el workflow lo envía por stdin sobre SSH).
#
#   IMAGE_TAG=<sha> VPS_APP_DIR=/opt/gha-realworld bash -s < deploy/remote-deploy.sh
#
# Hace: actualiza el repo, fija el tag, levanta los contenedores, espera el
# healthcheck y, si falla, vuelve al tag anterior.
#
# Variables opcionales:
#   SKIP_GIT_PULL=1   no hace fetch/reset (útil para probar en local)
#   SKIP_PULL=1       no hace docker compose pull (imágenes ya locales)
set -euo pipefail

TAG="${IMAGE_TAG:?falta IMAGE_TAG}"
APP_DIR="${VPS_APP_DIR:-/opt/gha-realworld}"

cd "$APP_DIR"

if [ "${SKIP_GIT_PULL:-0}" != "1" ]; then
  echo "==> Actualizando repo en $APP_DIR"
  git fetch --depth=1 origin main
  git reset --hard origin/main
fi

[ -f .env ] || { echo "ERROR: falta $APP_DIR/.env (cópialo de .env.example)"; exit 1; }

read_env() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- || true; }
set_env() {
  local key="$1" value="$2"
  grep -vE "^${key}=" .env > .env.tmp || true
  printf '%s=%s\n' "$key" "$value" >> .env.tmp
  mv .env.tmp .env
}

PREVIOUS_TAG="$(read_env IMAGE_TAG)"
APP_DOMAIN="$(read_env APP_DOMAIN)"
HTTP_PORT="$(read_env HTTP_PORT)"; HTTP_PORT="${HTTP_PORT:-8080}"

if [ -n "$APP_DOMAIN" ] && [ "${APP_DOMAIN#:}" = "$APP_DOMAIN" ]; then
  BASE_URL="https://$APP_DOMAIN"
else
  BASE_URL="http://localhost:$HTTP_PORT"
fi

echo "==> Tag nuevo: $TAG (anterior: ${PREVIOUS_TAG:-ninguno})"

if [ "${SKIP_PULL:-0}" != "1" ]; then
  echo "==> Descargando imágenes"
  if ! docker compose pull backend frontend; then
    echo "==> No se pudieron descargar las imágenes; no se tocó nada"
    exit 1
  fi
fi

set_env IMAGE_TAG "$TAG"

deploy_ok=0
if docker compose up -d --remove-orphans --wait; then
  deploy_ok=1
else
  echo "==> docker compose up falló"
fi

if [ "$deploy_ok" = "1" ]; then
  echo "==> Healthcheck en $BASE_URL"
  HEALTH_RETRIES="${HEALTH_RETRIES:-30}"
  HEALTH_SLEEP="${HEALTH_SLEEP:-2}"
  for _ in $(seq 1 "$HEALTH_RETRIES"); do
    if curl -fsS "$BASE_URL/healthz" >/dev/null 2>&1 &&
       curl -fsS "$BASE_URL/api/tags" >/dev/null 2>&1; then
      if [ "${SEED_ON_DEPLOY:-0}" = "1" ] && command -v node >/dev/null 2>&1 && [ -f scripts/seed.mjs ]; then
        echo "==> Sembrando datos demo (idempotente) en $BASE_URL"
        SEED_URL="$BASE_URL" node scripts/seed.mjs || echo "==> Aviso: seed devolvió error (no bloquea deploy)"
      fi
      echo "==> Deploy OK: $TAG"
      docker compose ps
      exit 0
    fi
    sleep "$HEALTH_SLEEP"
  done
  echo "==> Healthcheck FALLÓ con el tag $TAG"
else
  echo "==> Healthcheck omitido: el arranque ya falló"
fi

docker compose logs --tail=80 backend frontend || true

if [ -n "$PREVIOUS_TAG" ] && [ "$PREVIOUS_TAG" != "$TAG" ] && [ "$PREVIOUS_TAG" != "local" ]; then
  echo "==> Rollback a $PREVIOUS_TAG"
  set_env IMAGE_TAG "$PREVIOUS_TAG"
  docker compose up -d --wait || true
  docker compose ps || true
else
  echo "==> No hay tag anterior válido para rollback"
fi

exit 1
