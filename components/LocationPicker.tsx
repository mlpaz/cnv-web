'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { CircleMarker, Map as LeafletMap } from 'leaflet'
import { Crosshair, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { ARGENTINA_CENTER, type LatLng } from '@/lib/geo'
import { createBrandMap, mapColors } from '@/components/map/brandMap'

/**
 * Selector de ubicación para el perfil: click en el mapa o "usar mi
 * ubicación". Escribe en inputs ocultos `latitude` / `longitude` para que el
 * form los mande. Se redondea a ~100 m: no hace falta la dirección exacta.
 */
export default function LocationPicker({ initial }: { initial: LatLng | null }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<CircleMarker | null>(null)
  const [pos, setPos] = useState<LatLng | null>(initial)
  const [geoError, setGeoError] = useState<string | null>(null)

  const round = (n: number) => Math.round(n * 1000) / 1000

  useEffect(() => {
    let cancelled = false
    let destroy: (() => void) | null = null
    ;(async () => {
      const host = containerRef.current
      if (!host) return
      const start = initial ?? ARGENTINA_CENTER
      const created = await createBrandMap(host, { center: [start.lat, start.lng], zoom: initial ? 11 : 4 }, () => cancelled)
      if (!created) return
      destroy = created.destroy
      const { map } = created
      mapRef.current = map
      markerRef.current = created.L.circleMarker([start.lat, start.lng], {
        radius: 10,
        color: '#fff',
        weight: 3,
        fillColor: mapColors().marker,
        fillOpacity: initial ? 1 : 0,
        opacity: initial ? 1 : 0,
      }).addTo(map)
      map.on('click', (e) => setPos({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }))
    })()
    return () => {
      cancelled = true
      destroy?.()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el mapa se crea una sola vez
  }, [])

  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return
    if (pos) {
      marker.setLatLng([pos.lat, pos.lng])
      marker.setStyle({ fillOpacity: 1, opacity: 1 })
    } else {
      marker.setStyle({ fillOpacity: 0, opacity: 0 })
    }
  }, [pos])

  const useMyLocation = () => {
    setGeoError(null)
    if (!navigator.geolocation) return setGeoError('Tu navegador no permite obtener la ubicación.')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const next = { lat: round(p.coords.latitude), lng: round(p.coords.longitude) }
        setPos(next)
        mapRef.current?.setView([next.lat, next.lng], 12)
      },
      () => setGeoError('No pudimos obtener tu ubicación. Marcala tocando el mapa.'),
      { enableHighAccuracy: false, timeout: 10000 }
    )
  }

  return (
    <div>
      <input type="hidden" name="latitude" value={pos?.lat ?? ''} />
      <input type="hidden" name="longitude" value={pos?.lng ?? ''} />
      <div className="overflow-hidden rounded-xl border border-outline-variant">
        <div ref={containerRef} className="h-72 w-full" role="region" aria-label="Mapa para marcar tu ubicación" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={useMyLocation}>
          <Crosshair size={16} aria-hidden /> Usar mi ubicación
        </Button>
        {pos && (
          <Button size="sm" variant="ghost" onClick={() => setPos(null)}>
            <X size={16} aria-hidden /> Quitar ubicación
          </Button>
        )}
        <span className="text-sm text-on-surface-variant">
          {pos ? 'Ubicación marcada. Podés tocar el mapa para moverla.' : 'Tocá el mapa para marcar dónde facilitás.'}
        </span>
      </div>
      {geoError && <p className="field-error">{geoError}</p>}
    </div>
  )
}
