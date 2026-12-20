'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { ARGENTINA_CENTER, type LatLng } from '@/lib/geo'
import { createBrandMap, mapColors } from '@/components/map/brandMap'

export type MapPoint = { slug: string; name: string; place: string; lat: number; lng: number }

/** Popup armado con nodos DOM (textContent): nunca HTML con datos del usuario. */
function popupContent(p: MapPoint) {
  const wrap = document.createElement('div')
  const link = document.createElement('a')
  link.href = `/facilitadores/${encodeURIComponent(p.slug)}`
  link.textContent = p.name
  link.style.fontWeight = '700'
  wrap.appendChild(link)
  if (p.place) {
    const place = document.createElement('div')
    place.textContent = p.place
    place.style.fontSize = '0.85rem'
    wrap.appendChild(place)
  }
  return wrap
}

/**
 * Mapa de facilitadores con la estética de la página (ver components/map/brandMap.ts).
 * Se carga solo en el navegador (components/FacilitatorMapLazy.tsx).
 */
export default function FacilitatorMap({ points, userPosition }: { points: MapPoint[]; userPosition?: LatLng | null }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    let destroy: (() => void) | null = null
    ;(async () => {
      const host = containerRef.current
      if (!host) return
      const created = await createBrandMap(
        host,
        { center: [ARGENTINA_CENTER.lat, ARGENTINA_CENTER.lng], zoom: 4, scrollWheelZoom: false },
        () => cancelled
      )
      if (!created) return
      destroy = created.destroy
      const { L, map } = created
      const c = mapColors()

      const bounds = L.latLngBounds([])
      for (const p of points) {
        L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: c.marker, fillOpacity: 0.92 })
          .bindPopup(popupContent(p))
          .addTo(map)
        bounds.extend([p.lat, p.lng])
      }
      if (userPosition) {
        // Halo + punto en color cálido: se distingue de los facilitadores (azul).
        L.circleMarker([userPosition.lat, userPosition.lng], {
          radius: 18,
          stroke: false,
          fillColor: c.user,
          fillOpacity: 0.18,
          interactive: false,
        }).addTo(map)
        L.circleMarker([userPosition.lat, userPosition.lng], {
          radius: 8,
          color: '#fff',
          weight: 3,
          fillColor: c.user,
          fillOpacity: 1,
        })
          .bindTooltip('Tu ubicación')
          .addTo(map)
        bounds.extend([userPosition.lat, userPosition.lng])
      }
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 11 })
    })()
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [points, userPosition])

  return <div ref={containerRef} className="h-full min-h-[320px] w-full" role="region" aria-label="Mapa de facilitadores" />
}
