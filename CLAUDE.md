# Red CNV Argentina — Guía de desarrollo

Misma arquitectura y organización de carpetas que `magic/cartones`.

## Stack
- **Next.js 16** (App Router, Turbopack) + React 19 + TypeScript estricto. Node 26 LTS obligatorio (`.nvmrc`, `engines >=26` + `engineStrict` en pnpm-workspace.yaml: el install falla con Node viejo). pnpm.
- **Tailwind v4**: tokens en `app/globals.css` bajo `@theme` (paleta del boceto `example.html`), componentes en `@layer components` (`.btn`, `.card`, `.chip`, `.field-input`…).
- **Prisma 7** con generador `prisma-client` → `lib/generated/prisma` (no se versiona), `PrismaPg`, config en `prisma.config.ts` (lee `.env.local`).
- **NextAuth v4**, estrategia JWT: Google + Credentials (bcrypt). `proxy.ts` (ex-middleware) hace la primera barrera.

## Carpetas
```
app/<ruta>/page.tsx        server component (título fuera del Suspense)
app/<ruta>/loading.tsx     skeleton de la ruta
app/<ruta>/actions.ts      server actions de esa ruta ('use server')
app/<ruta>/XClient.tsx     client components propios de la ruta (PascalCase)
app/api/<dominio>/.../route.ts   route handlers (fotos, NextAuth)
components/ui/             kit de diseño (Button, Field, Select, Panel, Badge, Alert, Skeleton…) — usar siempre
components/<Nombre>.tsx    componentes compartidos; components/<dominio>/ para agrupados (home/)
db/<entidad>/repository.ts acceso a datos (único lugar con queries de Prisma)
lib/                       helpers: auth, auth-helpers, roles, validation (zod), geo, rateLimit, urls, photos…
types/next-auth.d.ts       tipos de sesión/JWT
prisma/                    schema, migraciones, seed
scripts/                   scripts de mantenimiento (tsx)
DOCS/                      documentación funcional
```

## Patrón de página: SSR + Suspense + Skeleton
`page.tsx` renderiza el encabezado al instante; un componente async interno hace el `await` y va dentro de `<Suspense fallback={<Skeleton… />}>`. `export const dynamic = 'force-dynamic'` en la page.

## Seguridad (no negociable)
- **Autorización en el servidor siempre**: `requireAuth/requireFacilitator/requireAdmin` en pages/layouts; las variantes `*NoRedirect` en actions y route handlers. `proxy.ts` es solo una primera barrera.
- Los permisos se deciden con el rol leído de la base (`getUser()`), no con el del token.
- Las mutaciones de un facilitador filtran por su `profileId` (ver `db/workshops/repository.ts`).
- Toda entrada pasa por zod (`lib/validation.ts`). Links: solo http(s) (`lib/urls.ts`). Redirects: solo rutas internas (`safeRedirectPath`).
- Fotos: tipo detectado por magic bytes (JPG/PNG/WebP), máx. 2 MB, servidas con `nosniff` y CSP `default-src 'none'`.
- Nunca usar `alert()` / `confirm()` / `prompt()` del navegador: pop-ups con `Modal` y confirmaciones con `useConfirm()` de `components/ui`.
- Nunca insertar HTML con datos de usuario (los popups del mapa se arman con `textContent`).
- `lib/rateLimit.ts` es en memoria (un proceso). Con varias instancias, migrar a Redis/Upstash.

## Roles y solicitudes
- `USER` → envía solicitud (`FacilitatorApplication`). Cada admin vota (`ApplicationReview`, un voto por admin).
- Con `REQUIRED_APPROVALS` aprobaciones (env, default 1) → `FACILITATOR` + perfil creado **oculto**. Un rechazo la cierra. Un admin no puede revisar su propia solicitud.
- Para pasar a doble aprobación: `REQUIRED_APPROVALS=2`. No requiere cambios de código.

## Búsqueda por cercanía
`searchFacilitators` calcula haversine en memoria sobre los perfiles filtrados (alcanza para miles). Si crece, pasar a PostGIS manteniendo la firma.

## Lugares (provincia → ciudad → dirección)
- `components/PlaceFields.tsx`: flujo paso a paso sincronizado con el mapa (perfil y actividades). Cada paso se habilita cuando el anterior es válido.
- Provincias/localidades: `lib/data/localidades.json` (Georef, datos.gob.ar, CC BY 4.0), helpers en `lib/places.ts`. Regenerar con `pnpm exec tsx scripts/build-localidades.ts`.
- El servidor valida que la ciudad pertenezca a la provincia (`checkCity` en las actions) y guarda el nombre oficial.
- Dirección ↔ coordenadas: `lib/geocode.ts` (Nominatim, 1 req/s + caché) vía `/api/geocode` (solo facilitadores).
- Autocompletar: `Autocomplete` de `components/ui` (input de texto: sugerencias al escribir + completado en línea con Tab/→/Enter; solo acepta opciones de la lista). Usarlo en vez de `<select>` para listas largas.
