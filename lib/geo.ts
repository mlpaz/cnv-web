export type LatLng = { lat: number; lng: number }

const EARTH_RADIUS_KM = 6371

/** Distancia en km entre dos puntos (fórmula de haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

/** Parsea lat/lng de query params; null si faltan o están fuera de rango. */
export function parseLatLng(lat: unknown, lng: unknown): LatLng | null {
  const la = Number(lat)
  const ln = Number(lng)
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null
  return { lat: la, lng: ln }
}

export function formatDistance(km: number): string {
  if (km < 1) return 'a menos de 1 km'
  return `a ${Math.round(km).toLocaleString('es-AR')} km`
}

/** Centro aproximado de Argentina, para el mapa sin resultados. */
export const ARGENTINA_CENTER: LatLng = { lat: -38.4, lng: -63.6 }
