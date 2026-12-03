#!/usr/bin/env node
/*
 * Datos de demo para RealWorld (Conduit).
 *
 *   SEED_URL=http://localhost:8080 node scripts/seed.mjs
 *
 * Es idempotente: si un usuario ya existe hace login y si un artículo ya
 * existe lo salta. Así se puede correr después de cada deploy sin duplicar.
 */

const BASE = (process.env.SEED_URL ?? "http://localhost:8080").replace(/\/$/, "") + "/api";
const PASSWORD = "demo1234";

const USERS = [
  { username: "demo", email: "demo@realworld.demo", image: "/avatar-demo.svg", bio: "Cuenta de demostración para la clase de CI/CD." },
  { username: "ana", email: "ana@realworld.demo", image: "/avatar-ana.svg", bio: "Frontend. Vue, accesibilidad y CSS que no pelea." },
  { username: "luis", email: "luis@realworld.demo", image: "/avatar-luis.svg", bio: "Backend y bases de datos. Le gusta que los tests pasen." },
  { username: "sofia", email: "sofia@realworld.demo", image: "/avatar-sofia.svg", bio: "SRE de día, lectora de postmortems de noche." },
  { username: "carlos", email: "carlos@realworld.demo", image: "/avatar-carlos.svg", bio: "Aprendiendo Docker a base de romper cosas en staging." },
];

const ARTICLES = [
  {
    title: "De cero a CI con GitHub Actions",
    description: "El camino mínimo para que cada push corra los tests solito.",
    tags: ["github-actions", "ci-cd", "tutorial"],
    author: "luis",
    body: `## El problema

En el equipo nadie corría los tests antes de hacer push. El resultado: \`main\` roto
un viernes a las 6 p. m.

## La solución mínima

Un archivo \`.github/workflows/ci.yml\` con tres pasos:

\`\`\`yaml
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun test
\`\`\`

## Lo que aprendimos

- El pipeline tiene que ser **rápido**: si tarda más de 5 minutos, la gente lo ignora.
- Un check rojo tiene que **bloquear el merge**, si no, es decoración.
- \`--frozen-lockfile\` evita que CI instale versiones distintas a las de tu máquina.`,
  },
  {
    title: "Docker en producción: los detalles que nadie te cuenta",
    description: "Multi-stage builds, healthchecks y por qué no corres como root.",
    tags: ["docker", "devops", "tutorial"],
    author: "sofia",
    body: `## Multi-stage no es opcional

Una imagen de build con todas las dependencias de desarrollo pesa 1 GB. La imagen
final con solo el artefacto pesa 120 MB y arranca más rápido.

\`\`\`dockerfile
FROM oven/bun:1 AS build
RUN bun run build

FROM oven/bun:1
COPY --from=build /app/.output ./.output
\`\`\`

## Healthcheck o te enteras a la mala

Si el contenedor no declara un healthcheck, Docker lo considera sano mientras el
proceso siga vivo. Un backend que responde 500 a todo sigue "arriba".

> Un healthcheck honesto consulta una ruta que toque la base de datos.

## Tres reglas de la casa

1. Una imagen, un proceso.
2. Configuración por variables de entorno, nunca en la imagen.
3. El log va a stdout, no a un archivo dentro del contenedor.`,
  },
  {
    title: "Despliegue continuo sin sustos: healthcheck y rollback",
    description: "Qué hacer cuando el deploy sale mal a las 9 de la noche.",
    tags: ["ci-cd", "devops", "docker"],
    author: "sofia",
    body: `El deploy automático da miedo hasta que tienes dos cosas: **healthcheck** y
**rollback**.

## El guion

1. Construir la imagen y etiquetarla con el SHA del commit.
2. Subirla al registry.
3. En el servidor: \`docker compose pull && docker compose up -d --wait\`.
4. Curlear \`/healthz\` y una ruta real de la API.
5. Si falla, volver a la etiqueta anterior.

\`\`\`bash
if ! curl -fsS https://demo.midominio.com/api/tags; then
  docker compose up -d --wait   # con IMAGE_TAG anterior
  exit 1
fi
\`\`\`

## Por qué etiquetar con el SHA

\`:latest\` no dice qué código está corriendo. Con el SHA puedes mirar el historial
de git y saber exactamente qué versión está en producción.`,
  },
  {
    title: "Vue 3 + Pinia: estado que se entiende",
    description: "Menos magia, más funciones puras y stores pequeños.",
    tags: ["vue", "typescript", "frontend"],
    author: "ana",
    body: `## Stores pequeños

Un store de 500 líneas es un monolito con otro nombre. Nosotros dividimos por
dominio: \`auth\`, \`article\`, \`home\`, \`profile\`.

\`\`\`js
export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const isAuthenticated = computed(() => Boolean(user.value));
  return { user, isAuthenticated };
});
\`\`\`

## Composition API sin ceremonia

Lo que más nos ayudó fue dejar de pensar en "opciones" y empezar a pensar en
**funciones que devuelven estado**. Se testea y se lee mucho mejor.

## Accesibilidad

- Todo botón con icono necesita \`aria-label\`.
- El foco tiene que ser visible. Siempre.`,
  },
  {
    title: "SQLite en producción: ¿sí o no?",
    description: "Una base de datos en un archivo, con sus ventajas y sus límites.",
    tags: ["backend", "sqlite", "devops"],
    author: "luis",
    body: `SQLite no es un juguete: es el motor de base de datos más desplegado del
planeta. Pero tiene reglas claras.

## Cuándo sí

- Una sola instancia.
- Escrituras moderadas.
- Quieres backups triviales: copiar un archivo.

## Cuándo no

- Varias réplicas del backend escribiendo a la vez.
- Necesitas alta disponibilidad de verdad.

## El detalle que muerde

El archivo tiene que vivir en un **volumen persistente**. Si la base está dentro
del contenedor, el siguiente deploy te borra los datos y te enteras en la demo.

\`\`\`yaml
volumes:
  - backend_data:/data
\`\`\``,
  },
  {
    title: "Checklist antes de abrir un pull request",
    description: "Seis preguntas que evitan la mitad de los comentarios de review.",
    tags: ["github-actions", "ci-cd", "tutorial"],
    author: "demo",
    body: `Antes de pedir review:

- [ ] ¿Los tests pasan en local? ¿Y el lint?
- [ ] ¿El PR hace **una** cosa?
- [ ] ¿El título explica el *por qué*?
- [ ] ¿Agregué datos de prueba o migraciones?
- [ ] ¿Actualicé el README si cambió el setup?
- [ ] ¿Revisé el diff completo antes de pedir review?

## El truco del diff

Abre tu propio PR y léelo como si fuera de otra persona. Siempre encuentras algo:
un \`console.log\`, un archivo de más, un typo en la documentación.`,
  },
  {
    title: "Observabilidad mínima para un side project",
    description: "Logs estructurados, un /healthz y nada más. Por ahora.",
    tags: ["devops", "backend", "tutorial"],
    author: "carlos",
    body: `No necesitas Prometheus, Grafana y un equipo de SRE para saber si tu app está
viva. Empieza con lo mínimo:

## 1. Un endpoint de salud

\`\`\`http
GET /api/tags
\`\`\`

Si responde 200, la app y la base de datos están bien.

## 2. Logs a stdout

\`\`\`js
console.log(JSON.stringify({ level: "info", msg: "article created", slug }));
\`\`\`

Docker ya los captura. \`docker compose logs -f\` es tu primer dashboard.

## 3. Un chequeo externo

Un cron cada 5 minutos que curlee \`/healthz\` y te avise si falla. Eso es el 90 %
del valor de un sistema de monitoreo.`,
  },
  {
    title: "Lo que aprendí rompiendo producción un martes",
    description: "Un postmortem sin culpables y con tres acciones concretas.",
    tags: ["devops", "ci-cd"],
    author: "carlos",
    body: `## Qué pasó

Un deploy cambió una variable de entorno y la API empezó a responder 500. No
teníamos healthcheck, así que el deploy se reportó como exitoso.

## Línea de tiempo

| Hora | Evento |
|------|--------|
| 14:05 | Deploy "exitoso" |
| 14:20 | Primer reporte de usuario |
| 14:35 | Rollback manual |

## Las tres acciones

1. Healthcheck obligatorio en el deploy.
2. Un solo lugar para las variables de entorno, versionado.
3. Ensayar el rollback: si nunca lo probaste, no existe.

## La lección

El problema no fue el error humano. Fue que el sistema **permitía** desplegar sin
verificar que la app respondiera.`,
  },
];

const COMMENTS = [
  "Muy claro, justo lo que necesitaba para la clase.",
  "El tip del volumen persistente me salvó una demo.",
  "Agregaría una sección sobre secretos en GitHub Actions.",
  "¿Por qué no usar `docker compose up --wait` en el deploy?",
  "Buenísimo el checklist, lo voy a copiar tal cual.",
];

async function api(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Token ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { ok: res.ok, status: res.status, data };
}

async function ensureUser(user) {
  const reg = await api("/users", {
    method: "POST",
    body: { user: { username: user.username, email: user.email, password: PASSWORD } },
  });

  if (reg.ok) {
    console.log(`  + usuario ${user.username}`);
    return { token: reg.data.user.token, username: user.username };
  }

  const login = await api("/users/login", {
    method: "POST",
    body: { user: { email: user.email, password: PASSWORD } },
  });
  if (!login.ok) throw new Error(`no pude crear ni loguear a ${user.username}: ${login.status}`);
  console.log(`  = usuario ${user.username} ya existía`);
  return { token: login.data.user.token, username: user.username };
}

async function run() {
  console.log(`Sembrando datos en ${BASE}`);
  console.log("\nUsuarios:");
  const sessions = {};
  for (const user of USERS) {
    sessions[user.username] = await ensureUser(user);
    const update = await api("/user", {
      method: "PUT",
      token: sessions[user.username].token,
      body: { user: { bio: user.bio, image: user.image } },
    });
    if (!update.ok) console.warn(`  ! no pude actualizar el perfil de ${user.username}`);
  }

  console.log("\nArtículos:");
  const created = [];

  // El slug que genera la API lleva un sufijo aleatorio, así que la forma
  // fiable de saber si ya existe es comparar por título.
  const existing = await api("/articles?limit=100");
  if (!existing.ok) throw new Error(`no pude listar artículos: ${existing.status}`);
  const existingByTitle = new Map(
    (existing.data?.articles ?? []).map((a) => [a.title.trim().toLowerCase(), a]),
  );

  for (const article of ARTICLES) {
    const already = existingByTitle.get(article.title.toLowerCase());
    if (already) {
      console.log(`  = artículo "${article.title}" ya existía`);
      created.push({ ...article, slug: already.slug, isNew: false });
      continue;
    }

    const res = await api("/articles", {
      method: "POST",
      token: sessions[article.author].token,
      body: {
        article: {
          title: article.title,
          description: article.description,
          body: article.body,
          tagList: article.tags,
        },
      },
    });
    if (!res.ok) {
      console.warn(`  ! falló "${article.title}": ${res.status} ${JSON.stringify(res.data)}`);
      continue;
    }
    console.log(`  + artículo "${article.title}" (por ${article.author})`);
    created.push({ ...article, slug: res.data.article.slug, isNew: true });
  }

  console.log("\nInteracciones:");
  let commentIndex = 0;
  for (const article of created.filter((a) => a.isNew)) {
    for (const username of Object.keys(sessions)) {
      if (username === article.author) continue;

      // Favoritos para que los contadores no estén en cero.
      const fav = await api(`/articles/${article.slug}/favorite`, {
        method: "POST",
        token: sessions[username].token,
      });
      if (!fav.ok) console.warn(`  ! favorito de ${username} en ${article.slug}: ${fav.status}`);

      if (commentIndex % 2 === 0) {
        const comment = await api(`/articles/${article.slug}/comments`, {
          method: "POST",
          token: sessions[username].token,
          body: { comment: { body: COMMENTS[commentIndex % COMMENTS.length] } },
        });
        if (!comment.ok) console.warn(`  ! comentario de ${username}: ${comment.status}`);
      }
      commentIndex++;
    }
  }

  const follows = [
    ["demo", "ana"],
    ["demo", "luis"],
    ["carlos", "sofia"],
    ["ana", "sofia"],
  ];
  for (const [follower, target] of follows) {
    const res = await api(`/profiles/${target}/follow`, {
      method: "POST",
      token: sessions[follower].token,
    });
    if (!res.ok) console.warn(`  ! follow ${follower} -> ${target}: ${res.status}`);
  }

  console.log("\nListo. Entra con demo@realworld.demo / " + PASSWORD);
}

run().catch((err) => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
