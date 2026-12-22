import { PROVINCES } from '@/lib/constants'

/**
 * Geocodificación con Nominatim (OpenStreetMap), solo del lado del servidor.
 * Política de uso (https://operations.osmfoundation.org/policies/nominatim/):
 * máx. 1 consulta por segundo, identificar la app (User-Agent) y cachear.
 * Si el uso crece, cambiar NOMINATIM_URL por un proveedor con clave o una
 * instancia propia, manteniendo estas dos funciones.
 */
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org'
const SITE = process.env.NEXTAUTH_URL || 'http://localhost:3000'
const USER_AGENT = `RedCNVArgentina/1.0 (+${SITE})`
const TIMEOUT_MS = 8000

export type Province = (typeof PROVINCES)[number]

export type GeoResult = {
  lat: number
  lng: number
  /** Calle y número ("Av. Corrientes 1234"), si los hay. */
  address: string | null
  city: string | null
  province: Province | null
  /**
   * Nombres candidatos para la localidad, del más al menos probable (ciudad,
   * pueblo, barrio…). En CABA el barrio va primero: Nominatim pone "Buenos
   * Aires" como ciudad y el barrio en suburb.
   */
  localities: string[]
}

// --- 1 consulta por segundo (cola simple en memoria del proceso) ---------
let nextSlot = 0
async function throttle() {
  const now = Date.now()
  const wait = Math.max(0, nextSlot - now)
  nextSlot = Math.max(now, nextSlot) + 1100
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
}

// --- Caché (24 h, máx. 1000 entradas) -----------------------------------
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const cache = new Map<string, { value: GeoResult | null; expires: number }>()
function cached(key: string) {
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit
  cache.delete(key)
  return null
}
function remember(key: string, value: GeoResult | null) {
  if (cache.size >= 1000) cache.delete(cache.keys().next().value!)
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS })
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

/** "Provincia de Buenos Aires", "Tierra del Fuego, Antártida e Islas…" → valor de PROVINCES. */
export function matchProvince(state: string | undefined | null): Province | null {
  if (!state) return null
  const s = normalize(state).replace(/^provincia (de |del )?/, '')
  if (s.includes('ciudad autonoma') || s === 'caba' || s.includes('capital federal')) return 'Ciudad Autónoma de Buenos Aires'
  return (
    PROVINCES.find((p) => normalize(p) === s) ??
    PROVINCES.find((p) => p !== 'Ciudad Autónoma de Buenos Aires' && s.startsWith(normalize(p))) ??
    null
  )
}

type NominatimAddress = Record<string, string | undefined>
type NominatimPlace = { lat: string; lon: string; address?: NominatimAddress }

function toResult(place: NominatimPlace): GeoResult {
  const a = place.address ?? {}
  const street = a.road ?? a.pedestrian ?? a.footway ?? null
  const province = matchProvince(a.state)
  const order =
    province === 'Ciudad Autónoma de Buenos Aires'
      ? [a.suburb, a.neighbourhood, a.quarter, a.city_district]
      : [a.city, a.town, a.village, a.municipality, a.hamlet, a.suburb, a.city_district, a.county]
  const localities = [...new Set(order.filter((x): x is string => !!x))]
  return {
    lat: Math.round(Number(place.lat) * 1e5) / 1e5,
    lng: Math.round(Number(place.lon) * 1e5) / 1e5,
    address: street ? [street, a.house_number].filter(Boolean).join(' ') : null,
    city: localities[0] ?? null,
    province,
    localities,
  }
}

async function nominatim(path: string, params: Record<string, string>) {
  await throttle()
  const url = `${NOMINATIM_URL}${path}?${new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    'accept-language': 'es',
    ...params,
  })}`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Referer: SITE },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`nominatim ${res.status}`)
  return res.json()
}

/** Dirección escrita → coordenadas (solo Argentina). null si no la encuentra. */
export async function geocodeAddress(query: string): Promise<GeoResult | null> {
  const q = query.trim().slice(0, 200)
  const key = `f:${normalize(q)}`
  const hit = cached(key)
  if (hit) return hit.value
  const places = (await nominatim('/search', { q, countrycodes: 'ar', limit: '1' })) as NominatimPlace[]
  const value = places[0] ? toResult(places[0]) : null
  remember(key, value)
  return value
}

/** Coordenadas → dirección. null si no hay nada cerca (p. ej. en el mar). */
export async function reverseGeocode(lat: number, lng: number): Promise<GeoResult | null> {
  // ~10 m de precisión alcanza y mejora la caché.
  const la = lat.toFixed(4)
  const ln = lng.toFixed(4)
  const key = `r:${la},${ln}`
  const hit = cached(key)
  if (hit) return hit.value
  const place = (await nominatim('/reverse', { lat: la, lon: ln, zoom: '18' })) as NominatimPlace & { error?: string }
  const value = place && !place.error && place.lat ? { ...toResult(place), lat, lng } : null
  remember(key, value)
  return value
}
