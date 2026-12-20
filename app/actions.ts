'use server'

import { searchFacilitators, type FacilitatorCardData } from '@/db/facilitators/repository'
import { parseSearchFilters, SEARCH_PAGE_SIZE } from '@/lib/searchFilters'

export type ResultsPage = { items: FacilitatorCardData[]; total: number; page: number }

/**
 * Una página de resultados del buscador, pedida en segundo plano desde la
 * lista (sin navegar ni cambiar la URL). Los filtros llegan del navegador:
 * se re-validan acá igual que los de la URL.
 */
export async function searchPageAction(query: unknown, page: unknown): Promise<ResultsPage> {
  const raw: Record<string, string> = {}
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) if (typeof v === 'string') raw[k] = v.slice(0, 120)
  }
  const results = await searchFacilitators(parseSearchFilters(raw))
  const totalPages = Math.max(1, Math.ceil(results.length / SEARCH_PAGE_SIZE))
  const p = Math.min(totalPages, Math.max(1, Math.floor(Number(page)) || 1))
  const from = (p - 1) * SEARCH_PAGE_SIZE
  return { items: results.slice(from, from + SEARCH_PAGE_SIZE), total: results.length, page: p }
}
