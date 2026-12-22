import { NextResponse } from 'next/server'
import { requireFacilitatorNoRedirect } from '@/lib/auth-helpers'
import { geocodeAddress, reverseGeocode } from '@/lib/geocode'
import { parseLatLng } from '@/lib/geo'
import { isRateLimited, RATE_LIMITED_MESSAGE } from '@/lib/rateLimit'

/**
 * Dirección ↔ coordenadas para el panel (solo facilitadores logueados).
 *   GET /api/geocode?q=Av. Corrientes 1234, CABA   → busca la dirección
 *   GET /api/geocode?lat=-34.6&lng=-58.38          → dirección de ese punto
 * Responde { result: GeoResult | null }.
 */
export async function GET(req: Request) {
  let user
  try {
    user = await requireFacilitatorNoRedirect()
  } catch {
    return NextResponse.json({ message: 'Tenés que ingresar como facilitador/a.' }, { status: 401 })
  }
  if (isRateLimited('geocode', user.id)) return NextResponse.json({ message: RATE_LIMITED_MESSAGE }, { status: 429 })

  const params = new URL(req.url).searchParams
  try {
    const q = params.get('q')?.trim()
    if (q) {
      if (q.length < 3) return NextResponse.json({ result: null })
      return NextResponse.json({ result: await geocodeAddress(q) })
    }
    const pos = parseLatLng(params.get('lat'), params.get('lng'))
    if (pos) return NextResponse.json({ result: await reverseGeocode(pos.lat, pos.lng) })
    return NextResponse.json({ message: 'Falta la dirección o la ubicación.' }, { status: 400 })
  } catch (err) {
    console.warn('[geocode] falló la consulta', err)
    return NextResponse.json({ message: 'El servicio de mapas no respondió. Probá de nuevo en un momento.' }, { status: 502 })
  }
}
