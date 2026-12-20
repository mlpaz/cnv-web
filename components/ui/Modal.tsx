'use client'

import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cx } from './cx'

/**
 * Pop-up con la estética de la página sobre <dialog> nativo: foco atrapado,
 * Esc y click afuera cierran (salvo `dismissible={false}`, p. ej. mientras guarda).
 * Usar siempre esto en vez de alert()/confirm() del navegador.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  closeOnBackdrop = true,
  size = 'sm',
  icon,
}: {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  dismissible?: boolean
  /** false cuando hay que arrastrar adentro (soltar afuera no debe cerrar). */
  closeOnBackdrop?: boolean
  size?: 'sm' | 'md'
  icon?: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault()
        if (dismissible) onClose()
      }}
      onClick={(e) => {
        // Click en el fondo (el propio <dialog>, fuera de la caja).
        if (e.target === e.currentTarget && dismissible && closeOnBackdrop) onClose()
      }}
      className={cx(
        'm-auto rounded-[var(--radius-organic)] border border-outline-variant bg-surface p-0 text-on-surface shadow-[var(--shadow-soft-hover)]',
        'backdrop:bg-[rgb(20_38_66/0.55)] backdrop:backdrop-blur-[2px]',
        size === 'sm' ? 'w-[min(92vw,26rem)]' : 'w-[min(92vw,36rem)]'
      )}
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-xl font-semibold">
                {title}
              </h2>
              {description && (
                <div id={descId} className="mt-1 text-[0.95rem] text-on-surface-variant">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={!dismissible}
              className="btn btn--ghost btn--sm -mr-2 -mt-1 min-h-9 px-2"
              aria-label="Cerrar"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          {children}
          {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
