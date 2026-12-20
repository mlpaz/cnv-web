'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cx } from '@/components/ui'

/**
 * Paginación en el navegador: no navega, avisa con `onChange` (el que la usa
 * decide cómo actualizar la URL y la lista, sin pedir nada al servidor).
 */
export default function PaginationControls({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null

  const pages = pageWindow(page, totalPages)
  const item = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3 text-sm font-bold transition-colors'

  return (
    <nav aria-label="Paginación de resultados" className="mt-6 flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className={cx(item, 'text-primary hover:bg-surface-container disabled:text-on-surface-variant/50 disabled:hover:bg-transparent')}
      >
        <ChevronLeft size={16} aria-hidden /> Anterior
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className={cx(item, 'text-on-surface-variant')} aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Página ${p}`}
            className={cx(
              item,
              p === page ? 'bg-primary text-on-primary shadow-[var(--shadow-soft)]' : 'text-on-surface hover:bg-surface-container'
            )}
          >
            {p}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className={cx(item, 'text-primary hover:bg-surface-container disabled:text-on-surface-variant/50 disabled:hover:bg-transparent')}
      >
        Siguiente <ChevronRight size={16} aria-hidden />
      </button>
    </nav>
  )
}

/** 1 … 4 5 6 … 12 (siempre primera, última y vecinas de la actual). */
function pageWindow(page: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total))
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | '…')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…')
    out.push(p)
  })
  return out
}
