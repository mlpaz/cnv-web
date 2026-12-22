'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { ARGENTINA_CENTER, type LatLng } from '@/lib/geo'
import { createBrandMap, mapColors } from '@/components/map/brandMap'

/** Un punto del mapa. `href` es una ruta interna (perfil o ancla de una actividad). */
export type MapPoint = {
  href: string
  title: string
  subtitle?: string
  lat: number
  lng: number
  /** Color: facilitador y taller (azul primario) o práctica (verde). */
  variant?: 'facilitator' | 'taller' | 'practica'
}

/** Popup armado con nodos DOM (textContent): nunca HTML con datos del usuario. */
function popupContent(p: MapPoint) {
  const wrap = document.createElement('div')
  const link = document.createElement('a')
  // Solo rutas internas.
  link.href = p.href.startsWith('/') && !p.href.startsWith('//') ? p.href : '/'
  link.textContent = p.title
  link.style.fontWeight = '700'
  wrap.appendChild(link)
  if (p.subtitle) {
    const sub = document.createElement('div')
    sub.textContent = p.subtitle
    sub.style.fontSize = '0.85rem'
    wrap.appendChild(sub)
  }
  return wrap
}

/**
 * Mapa de puntos (facilitadores o actividades) con la estética de la página
 * (ver components/map/brandMap.ts). Se carga solo en el navegador (PointsMapLazy).
 */
export default function PointsMap({
  points,
  userPosition,
  ariaLabel = 'Mapa',
  maxZoom = 11,
}: {
  points: MapPoint[]
  userPosition?: LatLng | null
  ariaLabel?: string
  /** Zoom máximo al encuadrar los puntos. */
  maxZoom?: number
}) {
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
        const fill = p.variant === 'practica' ? c.practica : c.marker
        L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: fill, fillOpacity: 0.92 })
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
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [32, 32], maxZoom })
    })()
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [points, userPosition, maxZoom])

  return <div ref={containerRef} className="h-full min-h-[280px] w-full" role="region" aria-label={ariaLabel} />
}
