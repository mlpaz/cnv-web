'use client'

import { useCallback, useRef, useState } from 'react'
import { AlertTriangle, HelpCircle } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'

export type ConfirmOptions = {
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** `danger` para acciones destructivas (borrar, rechazar). */
  variant?: 'primary' | 'danger'
}

export function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'primary',
}: ConfirmOptions & { open: boolean; onConfirm: () => void; onCancel: () => void }) {
  const danger = variant === 'danger'
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      icon={
        <span
          className={
            danger
              ? 'inline-flex h-10 w-10 items-center justify-center rounded-full bg-error-container text-error'
              : 'inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary'
          }
        >
          {danger ? <AlertTriangle size={20} aria-hidden /> : <HelpCircle size={20} aria-hidden />}
        </span>
      }
      footer={
        <>
          {/* En acciones destructivas el foco arranca en "Cancelar". */}
          <Button variant="ghost" onClick={onCancel} autoFocus={danger}>
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} autoFocus={!danger} variant={danger ? 'danger-solid' : 'primary'}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

/**
 * Confirmación con pop-up, como reemplazo de window.confirm():
 *   const { confirm, confirmDialog } = useConfirm()
 *   if (!(await confirm({ title: '¿Borrar?', variant: 'danger' }))) return
 *   …y renderizar {confirmDialog} en el componente.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)

  const confirm = useCallback((opts: ConfirmOptions) => {
    resolver.current?.(false)
    setOptions(opts)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const close = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }

  const confirmDialog = (
    <ConfirmDialog
      open={options !== null}
      title={options?.title ?? ''}
      description={options?.description}
      confirmLabel={options?.confirmLabel}
      cancelLabel={options?.cancelLabel}
      variant={options?.variant}
      onConfirm={() => close(true)}
      onCancel={() => close(false)}
    />
  )

  return { confirm, confirmDialog }
}
