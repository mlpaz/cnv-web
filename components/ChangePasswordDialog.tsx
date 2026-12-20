'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound } from 'lucide-react'
import { Alert, Button, Field, Input, Modal } from '@/components/ui'
import type { FormState } from '@/lib/validation'
import { changePasswordAction } from '@/app/backoffice/actions'

/**
 * Pop-up para cambiar la contraseña. Si la cuenta no tiene (solo Google),
 * pasa a "Crear contraseña" y no pide la actual.
 */
export default function ChangePasswordDialog({
  open,
  onClose,
  hasPassword,
  email,
}: {
  open: boolean
  onClose: () => void
  hasPassword: boolean
  /** Email de la cuenta, para que el gestor de contraseñas la asocie. */
  email: string
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
      description={
        hasPassword
          ? 'Ingresá tu contraseña actual y elegí una nueva.'
          : 'Tu cuenta entra con Google. Creá una contraseña para poder entrar también con tu email.'
      }
      icon={
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary">
          <KeyRound size={20} aria-hidden />
        </span>
      }
    >
      {/* Se monta de nuevo cada vez que se abre: campos y mensajes limpios. */}
      {open && <PasswordForm hasPassword={hasPassword} email={email} onClose={onClose} />}
    </Modal>
  )
}

function PasswordForm({ hasPassword, email, onClose }: { hasPassword: boolean; email: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(changePasswordAction, { ok: false })
  const [show, setShow] = useState(false)
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const e = state.errors ?? {}
  const type = show ? 'text' : 'password'

  useEffect(() => {
    if (!state.ok) return
    formRef.current?.reset()
    // Una cuenta solo-Google que creó contraseña: el menú pasa a "Cambiar contraseña".
    router.refresh()
  }, [state, router])

  if (state.ok) {
    return (
      <div className="space-y-5">
        <Alert variant="success">{state.message}</Alert>
        <div className="flex justify-end">
          <Button onClick={onClose} autoFocus>
            Cerrar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4" noValidate>
      {/* Para que el navegador/gestor de contraseñas asocie la cuenta. */}
      <input type="text" name="username" autoComplete="username" value={email} hidden readOnly />
      {hasPassword && (
        <Field label="Contraseña actual" htmlFor="pw-current" error={e.current}>
          <Input id="pw-current" name="current" type={type} autoComplete="current-password" required aria-invalid={!!e.current} />
        </Field>
      )}
      <Field label="Nueva contraseña" htmlFor="pw-new" error={e.password} hint="Mínimo 8 caracteres.">
        <Input id="pw-new" name="password" type={type} autoComplete="new-password" minLength={8} required aria-invalid={!!e.password} />
      </Field>
      <Field label="Repetí la nueva contraseña" htmlFor="pw-confirm" error={e.confirm}>
        <Input id="pw-confirm" name="confirm" type={type} autoComplete="new-password" required aria-invalid={!!e.confirm} />
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant">
        <input type="checkbox" checked={show} onChange={(ev) => setShow(ev.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
        Mostrar contraseñas
      </label>
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
        </Button>
      </div>
    </form>
  )
}
