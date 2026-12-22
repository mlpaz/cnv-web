import type { Map as LeafletMap, MapOptions } from 'leaflet'
import type { Topology, GeometryCollection } from 'topojson-specification'
import { MAP_CITIES } from './cities'

/**
 * Mapa con la estética de la página: sin relieve ni tiles de colores. La base
 * son los países en vectores (Natural Earth, dominio público, servido desde
 * nuestro bundle) pintados con los tokens --color-map-* de app/globals.css.
 * Encima, nombres de ciudades propios (./cities.ts) para la vista de país.
 * Desde STREETS_MIN_ZOOM (nivel ciudad) se suman las calles de OpenStreetMap,
 * teñidas a la paleta con CSS (.leaflet-streets-pane en app/globals.css).
 *
 * Tiles públicos de OSM: gratis con atribución y uso moderado
 * (https://operations.osmfoundation.org/policies/tiles/). Si el tráfico crece,
 * cambiar STREETS_URL por un proveedor con clave (MapTiler, Stadia).
 */

/** Zoom desde el que se ven las calles (y se ocultan nuestros rótulos de ciudades). */
export const STREETS_MIN_ZOOM = 9
const STREETS_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const MAX_ZOOM = 17

/** Argentina + Islas Malvinas y Georgias del Sur (ids ISO de Natural Earth). */
const ARGENTINE_IDS = new Set(['032', '238', '239'])

function token(name: string, fallback: string) {
  if (typeof window === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

export function mapColors() {
  return {
    landAr: token('--color-map-land-ar', '#ffffff'),
    landNeighbor: token('--color-map-land-neighbor', '#eff4fb'),
    borderAr: token('--color-map-border-ar', '#1b4d89'),
    borderNeighbor: token('--color-map-border-neighbor', '#b4c6de'),
    marker: token('--color-primary', '#1b4d89'),
    markerAlt: token('--color-tertiary', '#1f5f78'),
    user: token('--color-map-user', '#e0703a'),
    practica: token('--color-map-practica', '#2a9d73'),
  }
}

/**
 * Crea el mapa dentro de un `div` propio (hijo de `host`) para que dos
 * ejecuciones del efecto —StrictMode en desarrollo, o un re-render— nunca
 * compartan contenedor. Devuelve `null` si se canceló mientras cargaba
 * Leaflet. Llamar a `destroy()` en el cleanup del efecto.
 */
export async function createBrandMap(host: HTMLElement, options: MapOptions, isCancelled: () => boolean) {
  const L = (await import('leaflet')).default
  if (isCancelled()) return null

  const el = document.createElement('div')
  el.style.width = '100%'
  el.style.height = '100%'
  el.className = 'brand-map'
  host.appendChild(el)

  const map: LeafletMap = L.map(el, { minZoom: 3, maxZoom: MAX_ZOOM, zoomSnap: 0.5, ...options })
  let removed = false
  const destroy = () => {
    if (removed) return
    removed = true
    map.remove()
    el.remove()
  }

  // Orden de capas: países (250) < calles (260) < nombres (300) < marcadores (overlayPane, 400).
  map.createPane('base').style.zIndex = '250'
  map.createPane('streets').style.zIndex = '260'
  const labelsPane = map.createPane('labels')
  labelsPane.style.zIndex = '300'
  labelsPane.style.pointerEvents = 'none'

  map.attributionControl.setPrefix(false)
  map.attributionControl.addAttribution('Límites: Natural Earth')

  // Calles: solo al acercarse a nivel ciudad (en la vista de país, la silueta vectorial).
  L.tileLayer(STREETS_URL, {
    pane: 'streets',
    minZoom: STREETS_MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map)
  addCityLabels(L, map)

  // La geometría (~750 KB, ~200 KB gzip) va en un chunk aparte y se carga en
  // segundo plano: el mapa y los marcadores aparecen sin esperarla.
  void loadCountries(L, map, () => removed)

  return { L, map, destroy }
}

/**
 * Rótulos de ciudades por niveles según el zoom (texto fijo de ./cities.ts).
 * Desde STREETS_MIN_ZOOM se ocultan: los tiles de calles traen sus propios nombres.
 */
function addCityLabels(L: typeof import('leaflet'), map: LeafletMap) {
  const tiers = { 1: L.layerGroup(), 2: L.layerGroup() }
  for (const city of MAP_CITIES) {
    const label = document.createElement('span')
    label.textContent = city.name
    L.marker([city.lat, city.lng], {
      pane: 'labels',
      interactive: false,
      keyboard: false,
      icon: L.divIcon({ className: 'map-city', html: label, iconSize: undefined, iconAnchor: [3, 3] }),
    }).addTo(tiers[city.tier])
  }
  const update = () => {
    const z = map.getZoom()
    for (const [tier, minZoom] of [[1, 5], [2, 7]] as const) {
      const group = tiers[tier]
      const visible = z >= minZoom && z < STREETS_MIN_ZOOM
      if (visible && !map.hasLayer(group)) group.addTo(map)
      if (!visible && map.hasLayer(group)) group.remove()
    }
  }
  map.on('zoomend', update)
  map.whenReady(update)
}

async function loadCountries(L: typeof import('leaflet'), map: LeafletMap, isRemoved: () => boolean) {
  try {
    const [{ feature }, topoModule] = await Promise.all([
      import('topojson-client'),
      import('world-atlas/countries-50m.json'),
    ])
    if (isRemoved()) return
    const topo = ((topoModule as { default?: unknown }).default ?? topoModule) as unknown as Topology<{
      countries: GeometryCollection<{ name: string }>
    }>
    const c = mapColors()
    L.geoJSON(feature(topo, topo.objects.countries), {
      pane: 'base',
      interactive: false,
      style: (f) => {
        const isAr = ARGENTINE_IDS.has(String(f?.id))
        return {
          fillColor: isAr ? c.landAr : c.landNeighbor,
          fillOpacity: 1,
          color: isAr ? c.borderAr : c.borderNeighbor,
          weight: isAr ? 1.4 : 0.7,
        }
      },
    }).addTo(map)
  } catch (err) {
    // Sin países el mapa sigue funcionando (océano + nombres + marcadores).
    console.warn('No se pudo cargar la geometría del mapa', err)
  }
}
