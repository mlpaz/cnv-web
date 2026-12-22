'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import FacilitatorCard from '@/components/FacilitatorCard'
import ActivityCard from '@/components/ActivityCard'
import PaginationControls from '@/components/PaginationControls'
import { cx } from '@/components/ui'
import type { FacilitatorCardData } from '@/db/facilitators/repository'
import type { ActivityCardData } from '@/db/workshops/repository'
import { searchPageAction } from '@/app/actions'

/**
 * Lista paginada sin navegar: la primera página viene del servidor con la
 * home; las demás se piden en segundo plano (server action) y quedan en una
 * cache en memoria. La URL no cambia y nada se re-monta (ni el mapa ni los
 * filtros). La página siguiente se pide por adelantado.
 */
type Item = FacilitatorCardData | ActivityCardData

export default function ResultsList({
  mode,
  initialItems,
  total,
  pageSize,
  query,
  filtered,
}: {
  mode: 'facilitadores' | 'actividades'
  initialItems: Item[]
  total: number
  pageSize: number
  /** Filtros actuales (los mismos de la URL), para pedir las otras páginas. */
  query: Record<string, string>
  filtered: boolean
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const cache = useRef(new Map<number, Item[]>([[1, initialItems]]))
  const inflight = useRef(new Map<number, Promise<Item[]>>())
  const topRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState(initialItems)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Trae una página (de la cache, de un pedido en curso o del servidor). */
  const load = useCallback(
    (p: number) => {
      const cached = cache.current.get(p)
      if (cached) return Promise.resolve(cached)
      const pending = inflight.current.get(p)
      if (pending) return pending
      const req = searchPageAction(query, p)
        .then((res) => {
          const items: Item[] = res.items
          cache.current.set(p, items)
          return items
        })
        .finally(() => inflight.current.delete(p))
      inflight.current.set(p, req)
      return req
    },
    [query]
  )

  // Pide la página siguiente por adelantado (silencioso si falla).
  useEffect(() => {
    if (page < totalPages) load(page + 1).catch(() => {})
  }, [page, totalPages, load])

  const goTo = async (p: number) => {
    if (p < 1 || p > totalPages || p === page) return
    setError(null)
    const cached = cache.current.get(p)
    if (!cached) setLoading(true)
    try {
      const next = cached ?? (await load(p))
      setItems(next)
      setPage(p)
      const top = topRef.current
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch {
      setError('No pudimos cargar esa página. Probá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const from = (page - 1) * pageSize

  return (
    <div ref={topRef} className="scroll-mt-4">
      <p className="field-label mb-3" aria-live="polite">
        {`${total} ${
          mode === 'actividades' ? (total === 1 ? 'actividad' : 'actividades') : total === 1 ? 'facilitador/a' : 'facilitadores'
        }${filtered ? (mode === 'actividades' ? ' encontradas' : ' encontrados') : ''}${
          totalPages > 1 ? ` · mostrando ${from + 1}–${from + items.length}` : ''
        }`}
      </p>
      <div
        aria-busy={loading}
        className={cx('grid gap-4 transition-opacity duration-200 sm:grid-cols-2', loading && 'pointer-events-none opacity-50')}
      >
        {mode === 'actividades'
          ? (items as ActivityCardData[]).map((a) => <ActivityCard key={a.id} a={a} />)
          : (items as FacilitatorCardData[]).map((f) => <FacilitatorCard key={f.id} f={f} />)}
      </div>
      {error && <p className="field-error mt-3 text-center">{error}</p>}
      <PaginationControls page={page} totalPages={totalPages} onChange={goTo} />
    </div>
  )
}
