'use server'

import { searchFacilitators, type FacilitatorCardData } from '@/db/facilitators/repository'
import { searchActivities, type ActivityCardData } from '@/db/workshops/repository'
import { parseSearchFilters, parseSearchMode, SEARCH_PAGE_SIZE } from '@/lib/searchFilters'

export type ResultsPage =
  | { mode: 'facilitadores'; items: FacilitatorCardData[]; total: number; page: number }
  | { mode: 'actividades'; items: ActivityCardData[]; total: number; page: number }

/**
 * Una página de resultados del buscador (facilitadores o actividades, según
 * `ver`), pedida en segundo plano desde la lista: sin navegar ni cambiar la URL.
 * Los filtros llegan del navegador: se re-validan acá igual que los de la URL.
 */
export async function searchPageAction(query: unknown, page: unknown): Promise<ResultsPage> {
  const raw: Record<string, string> = {}
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) if (typeof v === 'string') raw[k] = v.slice(0, 120)
  }
  const filters = parseSearchFilters(raw)
  const paginate = <T,>(all: T[]) => {
    const totalPages = Math.max(1, Math.ceil(all.length / SEARCH_PAGE_SIZE))
    const p = Math.min(totalPages, Math.max(1, Math.floor(Number(page)) || 1))
    const from = (p - 1) * SEARCH_PAGE_SIZE
    return { items: all.slice(from, from + SEARCH_PAGE_SIZE), total: all.length, page: p }
  }
  if (parseSearchMode(raw) === 'actividades') {
    return { mode: 'actividades', ...paginate(await searchActivities(filters)) }
  }
  return { mode: 'facilitadores', ...paginate(await searchFacilitators(filters)) }
}
