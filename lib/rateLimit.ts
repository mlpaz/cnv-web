/**
 * Rate limit simple en memoria (ventana fija por clave). Alcanza para un solo
 * proceso de Node (VPS / `next start`). Con varias instancias (p. ej. Vercel)
 * cada una cuenta por separado: en ese caso migrar a Redis/Upstash o al
 * firewall de la plataforma, manteniendo esta misma firma.
 */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export const RATE_LIMIT = {
  /** Intentos de login con contraseña, por email. */
  login: { limit: 10, windowMs: 15 * 60 * 1000 },
  /** Solicitudes para sumarse, por IP o usuario. */
  apply: { limit: 5, windowMs: 60 * 60 * 1000 },
  /** Cambios de contraseña (incluye intentos con la actual mal), por usuario. */
  password: { limit: 8, windowMs: 15 * 60 * 1000 },
  /** Geocodificación (dirección ↔ mapa) en el panel, por usuario. */
  geocode: { limit: 60, windowMs: 10 * 60 * 1000 },
  /** Subida de fotos, por usuario. */
  upload: { limit: 20, windowMs: 60 * 60 * 1000 },
} as const

export type RateLimitId = keyof typeof RATE_LIMIT

export function isRateLimited(id: RateLimitId, key: string): boolean {
  const { limit, windowMs } = RATE_LIMIT[id]
  const now = Date.now()
  const k = `${id}:${key}`
  const bucket = buckets.get(k)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(k, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 10_000) sweep(now)
    return false
  }
  bucket.count++
  return bucket.count > limit
}

function sweep(now: number) {
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
}

export const RATE_LIMITED_MESSAGE = 'Hiciste demasiados intentos seguidos. Esperá un rato y probá de nuevo.'
