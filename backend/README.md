# Backend — RealWorld (Nitro + Prisma + Zod)

API del clon de Medium que usa este demo. Código original de
[realworld-apps/nitro-prisma-zod-realworld-example-app](https://github.com/realworld-apps/nitro-prisma-zod-realworld-example-app)
(MIT), usado aquí como base para la demo de CI/CD.

| Capa | Tecnología |
|------|-----------|
| Runtime | Bun |
| Framework | Nitro (rutas por archivo) |
| Base de datos | SQLite vía libSQL |
| ORM | Prisma 7 |
| Validación | Zod |
| Auth | JWT + bcrypt |

## Uso local

```bash
make setup   # dependencias + Prisma + schema
make run     # http://localhost:3000/api
make unit-test
make test-api        # suite Hurl (spec oficial de RealWorld)
```

## Estructura

```text
server/
  routes/api/        # endpoints (users, articles, comments, profiles, tags)
  utils/             # prisma, jwt, hashing, validación
  schemas/           # Zod
prisma/
  schema.prisma
  migrations/
specs/api/hurl/      # suite de integración (vendorizada desde RealWorld)
```

La suite de `specs/api` se copió del repo oficial `realworld-apps/realworld`
(MIT) para no depender de submódulos de git en la clase.
