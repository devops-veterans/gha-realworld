# RealWorld + GitHub Actions + Docker + VPS

Demo de clase: una aplicación real (clon de Medium, spec [RealWorld](https://realworld.show))
que corre en local con Docker, se prueba sola en cada push y se despliega en una VPS
con healthcheck y rollback.

| Pieza | Tecnología |
|---|---|
| Backend | Bun + Nitro + Prisma 7 + Zod + SQLite (libSQL) |
| Frontend | Vue 3 + Pinia + Vite |
| Reverse proxy / TLS | Caddy (Let's Encrypt automático) |
| Contenedores | Docker + Docker Compose |
| CI/CD | GitHub Actions → GHCR → SSH a la VPS |

Código base (MIT): [nitro-prisma-zod-realworld-example-app](https://github.com/realworld-apps/nitro-prisma-zod-realworld-example-app)
y [vue-realworld-example-app](https://github.com/realworld-apps/vue-realworld-example-app).
Los cambios de esta demo son infraestructura (Docker, CI/CD, seed, deploy) y la
vendorización del tema/spec para eliminar submódulos.

---

## 1. Correr en local

```bash
cp .env.example .env
# edita JWT_SECRET con: openssl rand -base64 48
docker compose up -d --build
```

- App: <http://localhost:8080>
- Health: <http://localhost:8080/healthz>
- API: <http://localhost:8080/api/tags>

Datos de demo (una sola vez):

```bash
SEED_URL=http://localhost:8080 node scripts/seed.mjs
```

Usuarios sembrados (contraseña `demo1234`): `demo@realworld.demo`,
`ana@realworld.demo`, `luis@realworld.demo`, `sofia@realworld.demo`,
`carlos@realworld.demo`.

Para desarrollo sin Docker:

```bash
cd backend  && make setup && make run     # :3000
cd frontend && bun install && VITE_API_URL=http://localhost:3000/api bun run serve
```

---

## 2. Arquitectura

```text
                    ┌──────────────────────────────┐
 navegador ──443──▶ │ frontend (Caddy)             │
                    │  /      → SPA Vue (dist)     │
                    │  /api/* → reverse_proxy      │
                    └──────────────┬───────────────┘
                                   │ red interna de Docker
                    ┌──────────────▼───────────────┐
                    │ backend (Bun + Nitro) :3000  │
                    │  Prisma → /data/realworld.db │
                    └──────────────────────────────┘
```

- **Un solo origen**: el frontend se compila con `VITE_API_URL=/api`, así que no
  hay CORS ni URLs de API hardcodeadas por entorno.
- **SQLite en volumen**: `backend_data:/data`. Si el volumen desaparece, se
  pierden los datos (lección incluida).
- **Migraciones al arrancar**: el entrypoint corre `prisma migrate deploy`
  antes de levantar Nitro.

---

## 3. CI (`.github/workflows/ci.yml`)

Se dispara en `push` a `main` y en cada `pull_request`. Tres jobs en paralelo:

| Job | Qué hace |
|---|---|
| `backend-unit` | `bun test` (validación Zod, JWT, errores Prisma) |
| `backend-api` | construye la **imagen Docker real**, la levanta y corre la suite oficial de API con **Hurl** (13 archivos) |
| `frontend` | `eslint` + `vite build` |
| `e2e-playwright` | levanta el stack completo con Docker Compose, siembra datos demo y ejecuta **Playwright** (login + navegación E2E), publicando el reporte HTML como artefacto |

Puntos para la clase:

- El job de API prueba el **mismo artefacto** que se despliega, no el código suelto.
- La suite Hurl es la spec oficial de RealWorld: si la app se desvía del contrato,
  el pipeline se pone rojo.
- `--frozen-lockfile` garantiza dependencias idénticas a las del repo.
- Bun está fijado en **1.4.5** en CI, en los Dockerfiles y en `packageManager`
  para que local, CI y deploy compilen con la misma versión.
- El build de la imagen usa la caché de GitHub Actions compartida con `Deploy`,
  así el segundo build reutiliza capas.

---

## 4. Deploy y release (`.github/workflows/deploy.yml`)

Se dispara cuando **CI termina en verde** en `main` (`workflow_run`) o a mano
(`workflow_dispatch`, con `image_tag` opcional para redeploy/rollback).

1. **Build**: construye backend y frontend y publica **solo el tag inmutable**
   `:<sha-del-commit>` en GHCR. El SHA se inyecta como `VITE_BUILD_SHA` y se ve
   en el footer de la app.
2. **Quality Gate · Playwright E2E**: descarga las imágenes publicadas `:<sha>`,
   levanta los contenedores reales, siembra el usuario `demo@realworld.demo` y
   ejecuta la suite E2E de Playwright (`e2e/`). **Si Playwright falla, el job
   `release` se bloquea automáticamente y no se despliega nada.**
3. **Release**: el job exige `needs.e2e-playwright.result == 'success'` y usa el
   environment **`production`**, donde basta **1 aprobación** de cualquiera de
   los revisores (`ipomares21`, `AlexanderGamboa`, `jm8069580` o `rcopriz`).
   Hasta que alguien aprueba, el run queda en *Waiting for approval*.
   - promueve `:<sha>` a `:latest` con `docker buildx imagetools create`,
   - hace un **smoke test** de las imágenes publicadas: levanta backend y
     frontend, verifica `/`, `/api/tags` y que el bundle incluya el SHA,
   - si `DEPLOY_ENABLED=true`, entra por SSH a la VPS y ejecuta
     `deploy/remote-deploy.sh <sha>` con healthcheck y rollback.

La aprobación es la frontera entre “imagen construida” y “versión publicada”:
`:latest` solo se mueve cuando un revisor aprueba. Si el CI está rojo,
`build-and-push` no corre y `release` tampoco.

Rollback / redeploy manual de un SHA ya publicado:

```bash
gh workflow run Deploy -f image_tag=<sha-anterior>
```

La variable `DEPLOY_ENABLED` permite tener repo y CI funcionando **antes** de
conectar la VPS: los pasos de SSH se omiten y el resto del release corre igual.

---

## 5. Conectar la VPS (Contabo, Hetzner, cualquier Ubuntu)

### 5.1 Preparar el servidor

```bash
# como root
curl -fsSL https://get.docker.com | sh
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /opt/gha-realworld && chown deploy:deploy /opt/gha-realworld
ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
```

```bash
# como deploy
git clone https://github.com/devops-veterans/gha-realworld.git /opt/gha-realworld
cd /opt/gha-realworld
cp .env.example .env
# APP_DOMAIN=demo.tudominio.com, HTTP_PORT=80, HTTPS_PORT=443 y JWT_SECRET
```

DNS: un registro `A` del dominio apuntando a la IP de la VPS (Caddy pide el
certificado solo la primera vez que arranca).

### 5.2 Configurar GitHub

```bash
gh variable set DEPLOY_ENABLED --body true
gh variable set VPS_APP_DIR --body /opt/gha-realworld
gh secret   set VPS_HOST --body 1.2.3.4
gh secret   set VPS_USER --body deploy
gh secret   set VPS_SSH_KEY < ~/.ssh/gha_realworld_deploy   # clave privada
```

La clave pública correspondiente va en `/home/deploy/.ssh/authorized_keys`.

### 5.3 Visibilidad de las imágenes

Los paquetes de GHCR nacen **privados**. En la VPS, o inicias sesión:

```bash
docker login ghcr.io -u <tu-usuario> -p <PAT-con-read:packages>
```

o (más simple para la clase) haces públicos los dos paquetes en
*GitHub → organización `devops-veterans` → Packages → gha-realworld-backend/frontend → Settings →
Change visibility*.


> **Contabo**: barato pero cobra por mes y el alta puede tardar. Para una clase
> de 2 h es mejor Hetzner/DigitalOcean/Vultr (cobro por hora) o tener la VPS
> creada con días de anticipación. Deja un **snapshot** antes de la demo.

---

## 6. Guion de la clase (flujo profesional)

Objetivo: mostrar un cambio visible en la app, el CI protegiendo `main`, la
aprobación manual del release y el SHA desplegado en el footer.

### 6.1 Línea base

En **Actions**, mostrar `CI` en verde en `main` y el último `Deploy` con
`Release a producción` aprobado. En la app (local `:8080` o VPS), señalar el
**footer**: `build <sha>` debe coincidir con el último commit desplegado.

### 6.2 Cambio visible en el front (rama + PR)

```bash
git checkout -b feat/hero-clase
# frontend/src/views/Home.vue, línea del banner:
#   <p>A place to share your knowledge.</p>
# → <p>A place to share your knowledge. Demo de CI/CD en vivo.</p>
git commit -am "Cambiar el subtítulo del hero para la demo"
git push -u origin feat/hero-clase
```

Abrir el PR y mostrar en **Checks**:

- `Frontend · lint + build` (~12 s) y, en **Artifacts**, el `frontend-dist`
  compilado del PR,
- `Backend · tests unitarios` y `Backend · tests de API (Hurl)`.

`main` está protegida: sin esos 3 checks el merge queda bloqueado.

### 6.3 Romper el contrato de la API (opcional, 2º PR)

```bash
git checkout -b fix/favoritos
# backend/server/utils/article.mapper.ts:
#   favoritesCount: article._count.favoritedBy,
#   → favoritesCount: 0,
git commit -am "Redondear favoritos a cero"
git push -u origin fix/favoritos
```

`backend-api` falla en `favorites.hurl` con `expected 0 == 1`: la suite Hurl
prueba el contrato, no el código suelto. Arreglar con `git revert --no-edit HEAD`
y push; el check vuelve a verde.

### 6.4 Merge → aprobación → release

1. Mergear el PR del front. Se dispara `CI` en `main`; al quedar verde arranca
   **`Deploy`** solo.
2. `Build · backend/frontend` publica `:<sha>` (tag inmutable).
3. **`Release a producción` queda en *Waiting for approval*** (environment
   `production`). Pedir a `ipomares21` o `AlexanderGamboa` que apruebe en
   Actions → *Review deployments* → **Approve and deploy**.
4. Al aprobar: se promueve `:<sha>` a `:latest`, corre el **smoke test** de las
   imágenes publicadas y, si hay VPS, se despliega.
5. Recargar la app: el texto nuevo **y** el `build <sha>` del footer cambiaron.
   Ese es el cierre: lo aprobado es exactamente lo que se ve.

### 6.5 Rollback en vivo (opcional)

Con un SHA anterior del footer/Deploy:

```bash
gh workflow run Deploy -f image_tag=<sha-anterior>
```

Pasa por la misma aprobación y vuelve a promover ese SHA a `:latest`. Si hay
VPS, `remote-deploy.sh` además restaura el tag anterior cuando el healthcheck
falla.

---

## 7. Comandos útiles

```bash
docker compose ps
docker compose logs -f backend
docker compose pull && docker compose up -d --wait
IMAGE_TAG=<sha> docker compose up -d --wait     # desplegar un tag concreto

cd backend && make unit-test
cd backend && make test-api-against HOST=https://demo.tudominio.com   # Hurl contra producción
```

> `make test-api-against` contra la instancia de la demo **crea usuarios y
> artículos de prueba**. Úsalo solo contra una instancia desechable o vuelve a
> sembrar después (`docker compose down -v && docker compose up -d --wait` +
> `scripts/seed.mjs`).

---

## 8. Licencias

- Backend: MIT — © Thinkster / realworld-apps.
- Frontend: MIT — © Emmanuel Vilsbol / realworld-apps.
- Tema Conduit y suite de API: MIT — realworld-apps/realworld.

Los textos de `LICENSE` se conservan en cada subdirectorio.
