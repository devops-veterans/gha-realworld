#!/bin/sh
set -e

DATABASE_URL="${DATABASE_URL:-file:/data/realworld.db}"
export DATABASE_URL

# Make sure the SQLite directory exists before Prisma opens the database.
DB_PATH="${DATABASE_URL#file:}"
mkdir -p "$(dirname "$DB_PATH")"

echo "[entrypoint] applying migrations to $DATABASE_URL"
bunx prisma migrate deploy

echo "[entrypoint] starting Nitro server"
exec bun .output/server/index.mjs
