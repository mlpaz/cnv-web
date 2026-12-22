'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { CircleMarker, Map as LeafletMap } from 'leaflet'
import { Crosshair, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { ARGENTINA_CENTER, type LatLng } from '@/lib/geo'
import { createBrandMap, mapColors } from '@/components/map/brandMap'

export type PickSource = 'map' | 'gps' | 'clear'

/** Pedido de mover la vista (cambiar `key` para volver a aplicarlo). */
export type MapFocus = { key: number; bounds?: [number, number, number, number]; center?: LatLng; zoom?: number }

/**
 * Selector de ubicación: click en el mapa o "usar mi ubicación". Escribe en
 * inputs ocultos `latitude` / `longitude` para que el form los mande.
 * Con zoom de ciudad se ven las calles (ver STREETS_MIN_ZOOM en brandMap).
 *
 * Sin `value`: maneja su propio estado (perfil). Con `value` + `onChange`:
 * controlado desde afuera (PlaceFields lo sincroniza con la dirección). Si el
 * valor cambia desde afuera y queda fuera de la vista, el mapa se centra ahí.
 */
export default function LocationPicker({
  initial = null,
  value,
  onChange,
  emptyHint = 'Tocá el mapa para marcar dónde facilitás.',
  focus,
}: {
  initial?: LatLng | null
  value?: LatLng | null
  onChange?: (pos: LatLng | null, source: PickSource) => void
  /** Texto cuando todavía no hay punto marcado. */
  emptyHint?: string
  /** Zoom a una provincia (bounds [s, o, n, e]) o a una ciudad (center + zoom). */
  focus?: MapFocus | null
}) {
  const controlled = value !== undefined
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<CircleMarker | null>(null)
  const [own, setOwn] = useState<LatLng | null>(initial)
  const [geoError, setGeoError] = useState<string | null>(null)
  const pos = controlled ? value : own
  // El handler de click del mapa se registra una vez: lee siempre el último set.
  const setRef = useRef<(p: LatLng | null, s: PickSource) => void>(() => {})
  // Último pedido de vista: si llega antes de que el mapa exista, se aplica al crearlo.
  const focusRef = useRef<MapFocus | null | undefined>(focus)
  focusRef.current = focus

  const applyFocus = (map: LeafletMap, f: MapFocus | null | undefined) => {
    if (!f) return
    if (f.bounds) {
      const [s, w, n, e] = f.bounds
      map.fitBounds([
        [s, w],
        [n, e],
      ])
    } else if (f.center) {
      map.setView([f.center.lat, f.center.lng], f.zoom ?? 13)
    }
  }

  const set = (p: LatLng | null, source: PickSource) => {
    if (!controlled) setOwn(p)
    onChange?.(p, source)
  }
  setRef.current = set

  const round = (n: number) => Math.round(n * 100000) / 100000

  useEffect(() => {
    let cancelled = false
    let destroy: (() => void) | null = null
    ;(async () => {
      const host = containerRef.current
      if (!host) return
      const start = (controlled ? value : initial) ?? ARGENTINA_CENTER
      const hasStart = !!(controlled ? value : initial)
      const created = await createBrandMap(host, { center: [start.lat, start.lng], zoom: hasStart ? 15 : 4 }, () => cancelled)
      if (!created) return
      destroy = created.destroy
      const { map } = created
      mapRef.current = map
      markerRef.current = created.L.circleMarker([start.lat, start.lng], {
        radius: 10,
        color: '#fff',
        weight: 3,
        fillColor: mapColors().marker,
        fillOpacity: hasStart ? 1 : 0,
        opacity: hasStart ? 1 : 0,
      }).addTo(map)
      map.on('click', (e) => setRef.current({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }, 'map'))
      if (!hasStart) applyFocus(map, focusRef.current)
    })()
    return () => {
      cancelled = true
      destroy?.()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el mapa se crea una sola vez
  }, [])

  // Pedido de vista desde afuera (provincia / ciudad).
  useEffect(() => {
    if (mapRef.current && focus) applyFocus(mapRef.current, focus)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se aplica cuando cambia la key
  }, [focus?.key])

  // Marcador + encuadre cuando cambia la posición.
  useEffect(() => {
    const marker = markerRef.current
    const map = mapRef.current
    if (!marker || !map) return
    if (!pos) {
      marker.setStyle({ fillOpacity: 0, opacity: 0 })
      return
    }
    marker.setLatLng([pos.lat, pos.lng])
    marker.setStyle({ fillOpacity: 1, opacity: 1 })
    // Si vino de afuera (la dirección) y no se ve, ir hasta ahí.
    if (!map.getBounds().contains([pos.lat, pos.lng]) || map.getZoom() < 12) map.setView([pos.lat, pos.lng], 16)
  }, [pos])

  const useMyLocation = () => {
    setGeoError(null)
    if (!navigator.geolocation) return setGeoError('Tu navegador no permite obtener la ubicación.')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const next = { lat: round(p.coords.latitude), lng: round(p.coords.longitude) }
        set(next, 'gps')
        mapRef.current?.setView([next.lat, next.lng], 16)
      },
      () => setGeoError('No pudimos obtener tu ubicación. Marcala tocando el mapa.'),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div>
      <input type="hidden" name="latitude" value={pos?.lat ?? ''} />
      <input type="hidden" name="longitude" value={pos?.lng ?? ''} />
      <div className="overflow-hidden rounded-xl border border-outline-variant">
        <div ref={containerRef} className="h-72 w-full" role="region" aria-label="Mapa para marcar la ubicación" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={useMyLocation}>
          <Crosshair size={16} aria-hidden /> Usar mi ubicación
        </Button>
        {pos && (
          <Button size="sm" variant="ghost" onClick={() => set(null, 'clear')}>
            <X size={16} aria-hidden /> Quitar ubicación
          </Button>
        )}
        <span className="text-sm text-on-surface-variant">
          {pos ? 'Ubicación marcada. Podés tocar el mapa para moverla.' : emptyHint}
        </span>
      </div>
      {geoError && <p className="field-error">{geoError}</p>}
    </div>
  )
}
