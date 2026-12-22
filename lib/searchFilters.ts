import { PROVINCES, RADIUS_OPTIONS } from '@/lib/constants'
import { parseLatLng } from '@/lib/geo'
import type { Modality } from '@/lib/generated/prisma/enums'
import type { FacilitatorSearch } from '@/db/facilitators/repository'

/** Facilitadores por página en el buscador. */
export const SEARCH_PAGE_SIZE = 4

export type RawQuery = { [key: string]: string | string[] | undefined }

/** Qué se busca: facilitadores (por defecto) o actividades (?ver=actividades). */
export type SearchMode = 'facilitadores' | 'actividades'

export function parseSearchMode(sp: RawQuery): SearchMode {
  return first(sp.ver) === 'actividades' ? 'actividades' : 'facilitadores'
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v
}

/**
 * Lee y valida los filtros del buscador (query de la URL o lo que manda el
 * navegador a la server action). Lo que no es válido se ignora.
 */
export function parseSearchFilters(sp: RawQuery): FacilitatorSearch {
  const q = first(sp.q)?.trim().slice(0, 100) || undefined
  const provinceRaw = first(sp.provincia)
  const province = PROVINCES.includes(provinceRaw as (typeof PROVINCES)[number]) ? provinceRaw : undefined
  const modalityRaw = first(sp.modalidad)
  const modality = modalityRaw === 'PRESENCIAL' || modalityRaw === 'VIRTUAL' ? (modalityRaw as Modality) : undefined
  const kindRaw = first(sp.tipo)
  const kind = kindRaw === 'taller' ? ('TALLER' as const) : kindRaw === 'practica' ? ('PRACTICA' as const) : undefined
  const near = parseLatLng(first(sp.lat), first(sp.lng))
  const radiusRaw = Number(first(sp.radio))
  const radiusKm = near && RADIUS_OPTIONS.includes(radiusRaw as (typeof RADIUS_OPTIONS)[number]) ? radiusRaw : null
  return { q, province: near ? undefined : province, modality, kind, near, radiusKm }
}

/** Solo los params de búsqueda conocidos, como strings (para mandarlos a la action). */
export function searchQueryOf(sp: RawQuery): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of ['ver', 'q', 'provincia', 'modalidad', 'tipo', 'lat', 'lng', 'radio']) {
    const v = first(sp[key])
    if (v) out[key] = v.slice(0, 120)
  }
  return out
}
