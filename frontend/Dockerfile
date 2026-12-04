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

# Commit SHA injected by the deploy workflow; the footer renders it.
ARG VITE_BUILD_SHA=local
ENV VITE_BUILD_SHA=$VITE_BUILD_SHA

RUN bun run build

# ---- runtime --------------------------------------------------------------
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

EXPOSE 80 443
