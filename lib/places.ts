/**
 * Provincias → localidades (Georef, datos.gob.ar, CC BY 4.0), desde
 * lib/data/localidades.json (se regenera con scripts/build-localidades.ts).
 * En el navegador se carga con `loadPlaces()` (chunk aparte, ~60 KB gzip);
 * en el servidor, `findCityInProvince` lo usa para validar.
 */
import type { LatLng } from '@/lib/geo'

/** [nombre, lat, lng] */
export type CityEntry = [string, number, number]
/** b: límites [sur, oeste, norte, este]; c: localidades ordenadas por nombre. */
export type ProvincePlaces = { b: [number, number, number, number]; c: CityEntry[] }
export type PlacesData = Record<string, ProvincePlaces>

let cache: Promise<PlacesData> | null = null

/** Carga (una vez) el archivo de localidades. */
export function loadPlaces(): Promise<PlacesData> {
  cache ??= import('@/lib/data/localidades.json').then((m) => (m.default ?? m) as unknown as PlacesData)
  return cache
}

export const normalizePlace = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** Prefijos que agrega Nominatim y la lista oficial no usa ("Ciudad de Mendoza" → "Mendoza"). */
const LOCALITY_PREFIXES = /^(ciudad de|municipio de|partido de|departamento de|departamento|comuna de) /

/** Busca la localidad (sin importar tildes ni mayúsculas) dentro de la provincia. */
export function findCity(data: PlacesData, province: string, city: string): CityEntry | null {
  const list = data[province]?.c
  if (!list || !city.trim()) return null
  const n = normalizePlace(city)
  const exact = list.find((c) => normalizePlace(c[0]) === n)
  if (exact) return exact
  const stripped = n.replace(LOCALITY_PREFIXES, '')
  return stripped !== n ? (list.find((c) => normalizePlace(c[0]) === stripped) ?? null) : null
}

/** Versión para el servidor (validación de formularios). */
export async function findCityInProvince(province: string, city: string): Promise<CityEntry | null> {
  return findCity(await loadPlaces(), province, city)
}

export function cityLatLng(c: CityEntry): LatLng {
  return { lat: c[1], lng: c[2] }
}

/** true si el punto cae dentro de los límites (con margen) de la provincia. */
export function inProvince(data: PlacesData, province: string, p: LatLng): boolean {
  const b = data[province]?.b
  if (!b) return false
  const [s, w, n, e] = b
  return p.lat >= s - 0.3 && p.lat <= n + 0.3 && p.lng >= w - 0.3 && p.lng <= e + 0.3
}

export type CityCheck = { ok: true; city: string | null } | { ok: false; field: 'city' | 'province'; message: string }

/**
 * La ciudad tiene que ser una localidad de la provincia elegida. Devuelve el
 * nombre oficial (con tildes y mayúsculas de Georef) para guardar.
 */
export async function checkCity(province: string | null, city: string | null): Promise<CityCheck> {
  if (!city) return { ok: true, city: null }
  if (!province) return { ok: false, field: 'province', message: 'Elegí primero la provincia.' }
  const found = await findCityInProvince(province, city)
  if (!found) return { ok: false, field: 'city', message: `Elegí una localidad de la lista de ${province}.` }
  return { ok: true, city: found[0] }
}
