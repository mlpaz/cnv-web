# Red CNV Argentina

Buscador de facilitadores de Comunicación Noviolenta: búsqueda por nombre o cercanía, perfiles públicos, backoffice para facilitadores y aprobación de solicitudes por admins.

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind v4 · Prisma 7 (Postgres, `@prisma/adapter-pg`) · NextAuth v4 (Google + email/contraseña) · Leaflet/OpenStreetMap · Node 26 LTS · pnpm.

## Puesta en marcha

```bash
nvm use                      # Node 26 LTS (.nvmrc); el install falla con versiones anteriores
pnpm install
cp env.example.txt .env.local   # completar NEXTAUTH_SECRET (openssl rand -base64 32) y Google
docker compose up -d         # Postgres en localhost:5439
pnpm db:migrate              # aplica prisma/migrations
pnpm db:seed                 # opcional: facilitadores de prueba
pnpm create-admin tu@email.com 'contraseña-segura' 'Tu Nombre'
pnpm dev
```

### Google OAuth
En console.cloud.google.com → Credentials → OAuth Client ID (Web). Redirect URI: `http://localhost:3000/api/auth/callback/google` (y la de producción). Cargar `GOOGLE_ID` / `GOOGLE_SECRET`.

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm typecheck` | `prisma generate` + `tsc --noEmit` |
| `pnpm db:migrate` | Nueva migración en desarrollo |
| `pnpm db:deploy` | Aplica migraciones en producción |
| `pnpm db:seed` | Datos de prueba (solo desarrollo) |
| `pnpm create-admin email [pass] [nombre]` | Crea o promueve un admin |

## Rutas

| Ruta | Acceso |
| --- | --- |
| `/` | Buscador (nombre, provincia, modalidad, cerca mío + radio) con mapa |
| `/facilitadores/[slug]` | Perfil público |
| `/backoffice/login` | Login (email/contraseña o Google). En el header: botón «Soy facilitador/a» |
| `/sumate` | Solicitud para sumarse (crea la cuenta si hace falta) y su estado |
| `/panel`, `/panel/talleres` | Backoffice del facilitador |
| `/admin/solicitudes` | Revisión de solicitudes (admins) |

Ver `CLAUDE.md` para la arquitectura y convenciones, y `DOCS/PRD.md` para el alcance funcional.
