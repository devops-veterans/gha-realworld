# Frontend — RealWorld (Vue 3 + Pinia + Vite)

SPA del clon de Medium que usa este demo. Código original de
[realworld-apps/vue-realworld-example-app](https://github.com/realworld-apps/vue-realworld-example-app)
(MIT). El CSS del tema (Conduit Minimal) se vendorizó en
`src/styles/conduit.css` para eliminar el submódulo de git.

## Uso local

```bash
bun install
VITE_API_URL=http://localhost:3000/api bun run serve   # http://localhost:8080
bun run lint
bun run build
```

Sin `VITE_API_URL` apunta a `https://api.realworld.show/api` (backend público de
la spec). En Docker se compila con `VITE_API_URL=/api` porque Caddy hace de
proxy inverso hacia el contenedor del backend (mismo origen, sin CORS).

## Estructura

```text
src/
  views/        # Home, Article, ArticleEdit, Login, Register, Profile, Settings
  components/   # lista de artículos, comentarios, paginación, tags...
  store/        # Pinia: auth, article, home, profile
  common/       # api.service (fetch), jwt.service, config
  styles/       # tema Conduit vendorizado
```
