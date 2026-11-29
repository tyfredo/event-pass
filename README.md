# EventPass

Plataforma para gestionar eventos con aforo limitado. Los **organizadores** crean eventos, controlan las inscripciones, validan la entrada con el QR del pase y consultan un reporte de asistencia. Los **asistentes** se inscriben, reciben un folio único y descargan o imprimen su pase con código QR.

## Enlaces

| | URL |
|---|---|
| Sitio web (Netlify) | https://event-pass-dev.netlify.app/ |
| API (Render) | https://event-pass-mfco.onrender.com/api |
| Estado de la API | https://event-pass-mfco.onrender.com/api/health |
| Documentación de la API | [docs/api.md](docs/api.md) |

La API usa el plan gratuito de Render: si no ha recibido visitas en un rato, la primera petición puede tardar cerca de un minuto mientras se enciende.

## Funciones

**Asistente**
- Registro e inicio de sesión con Firebase Authentication.
- Catálogo de eventos con lugares disponibles.
- Inscripción con folio único `EVP-<año>-<6 caracteres>`.
- "Mis inscripciones": ver el pase con QR, descargarlo, imprimirlo o cancelar la inscripción.

**Organizador**
- Crear, editar, abrir y cerrar sus eventos.
- Ver la lista de inscritos de cada evento.
- Validar la entrada escaneando el QR o escribiendo el folio (check-in).
- Reporte de asistencia: inscritos, ingresaron, pendientes, cancelados y porcentaje de asistencia.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Web (`apps/web`) | Nuxt 4, Vue 3, Pinia, Tailwind CSS, Firebase Auth |
| API (`apps/api`) | Node 24, Express 5, TypeScript, Zod, Firebase Admin, Firestore |
| Pruebas | Vitest, Supertest, Vue Test Utils |
| Despliegue | Docker, Render (API), Netlify (web), GitHub Actions (CI) |

## Estructura

```
event-pass/
├── apps/
│   ├── api/        API REST (módulos auth, events, registrations, checkins, reports)
│   └── web/        Aplicación Nuxt
├── docker/         Dockerfiles de la API y de la web
├── docs/           Documentación (api.md)
├── compose.yaml    Entorno local con Docker
├── render.yaml     Despliegue de la API en Render
├── netlify.toml    Despliegue de la web en Netlify
└── firestore.*     Reglas e índices de Firestore
```

## Correr en local

Requisitos: **Node 24** y **npm**, y un proyecto de Firebase con Authentication (correo y contraseña) y Firestore.

1. Instala las dependencias desde la raíz:

   ```bash
   npm install
   ```

2. Crea los archivos de variables de entorno a partir de [.env.example](.env.example). Ninguno se sube al repositorio.

   `apps/api/.env`, con la cuenta de servicio de Firebase:

   ```
   PORT=4000
   CORS_ORIGIN=http://localhost:3000
   ORGANIZER_CODE=<código que se pide al registrarse como organizador>
   FIREBASE_PROJECT_ID=
   FIREBASE_CLIENT_EMAIL=
   FIREBASE_PRIVATE_KEY=
   ```

   `apps/web/.env`, con la configuración web de Firebase (Configuración del proyecto → Tus apps):

   ```
   NUXT_PUBLIC_API_BASE=http://localhost:4000/api
   NUXT_PUBLIC_FIREBASE_API_KEY=
   NUXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NUXT_PUBLIC_FIREBASE_PROJECT_ID=
   NUXT_PUBLIC_FIREBASE_APP_ID=
   ```

3. Carga los datos de demostración (solo funciona contra el proyecto de desarrollo):

   ```bash
   npm run db:seed -w @eventpass/api
   ```

4. Levanta la API y la web al mismo tiempo:

   ```bash
   npm run dev
   ```

   - Web: http://localhost:3000
   - API: http://localhost:4000/api

### Modo mock (sin Firebase ni API)

Para trabajar solo en la interfaz, agrega `NUXT_PUBLIC_USE_MOCKS=true` a `apps/web/.env` y corre únicamente la web con `npm run dev:web`. La app usa datos simulados en memoria, que se reinician al recargar.

## Correr con Docker

Con los archivos `apps/api/.env` y `apps/web/.env` ya creados:

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:4000/api

Para detenerlo: `docker compose down`.

## Cuentas demo

Las crea el seed (`npm run db:seed -w @eventpass/api`). Todas usan la contraseña **`Password123`**.

| Rol | Correo | Notas |
|---|---|---|
| Organizador | `org1@eventpass.test` | Dueño de los 3 eventos de ejemplo |
| Organizador | `org2@eventpass.test` | Sin eventos; sirve para probar el 403 de otro organizador |
| Asistente | `ana@eventpass.test` | Inscrita a "Taller de Docker", folio `EVP-2026-SEED01` |
| Asistente | `beto@eventpass.test` | Inscrito a "Taller de Docker", folio `EVP-2026-SEED02` |
| Asistente | `carla@eventpass.test` | Sin inscripciones |

Eventos de ejemplo: "Congreso de Cómputo en la Nube" (abierto), "Taller de Docker" (casi lleno, 2 de 3) y "Hackathon pasado" (cerrado).

En **modo mock** las cuentas son otras: `org.ana@eventpass.test` (organizador) y `laura@eventpass.test` (asistente), con cualquier contraseña de 6 caracteres o más. El código de organizador simulado es `ORG-2026`.

## Pruebas

```bash
npm test
```

Corre las pruebas de la API y de la web. Para revisar los tipos de la web:

```bash
npm run typecheck -w @eventpass/web
```

## Despliegue

- **API en Render**: definida en [render.yaml](render.yaml) con Docker. Se despliega sola en cada push a `main`. Variables: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ORGANIZER_CODE` y `CORS_ORIGIN` (la URL de Netlify).
- **Web en Netlify**: definida en [netlify.toml](netlify.toml) (`apps/web`, Node 24). Variables: `NUXT_PUBLIC_API_BASE` (la URL de Render terminada en `/api`) y `NUXT_PUBLIC_FIREBASE_*`.
- El dominio de Netlify debe estar en Firebase → Authentication → Authorized domains.
- **CI**: [.github/workflows/ci.yml](.github/workflows/ci.yml) corre `npm ci`, typecheck, pruebas y build en cada pull request a `develop` y `main`.

## Flujo de trabajo

- Ramas `feature/<tarea>` que salen de `develop`.
- Pull request a `develop` con el CI en verde y una revisión.
- `main` se actualiza desde `develop` y dispara el despliegue.
