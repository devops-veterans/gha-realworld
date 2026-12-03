# syntax=docker/dockerfile:1

# ---- build ----------------------------------------------------------------
FROM oven/bun:1.4.5 AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# Same-origin by default: Caddy proxies /api/* to the backend container.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN bun run build

# ---- runtime --------------------------------------------------------------
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

EXPOSE 80 443
