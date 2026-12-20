'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Alert, Button, Field, Input } from '@/components/ui'

export default function LoginClient({ redirectTo, initialError }: { redirectTo: string; initialError: string | null }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(initialError)
  const [pending, setPending] = useState(false)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    const res = await signIn('credentials', {
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
      redirect: false,
    })
    setPending(false)
    if (!res || res.error) {
      setError(
        res?.error === 'RATE_LIMITED'
          ? 'Demasiados intentos. Esperá unos minutos y probá de nuevo.'
          : 'Email o contraseña incorrectos. Si te registraste con Google, entrá con el botón de Google.'
      )
      return
    }
    router.push(redirectTo)
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="nombre@ejemplo.com" />
      </Field>
      <Field label="Contraseña" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error && <Alert variant="error">{error}</Alert>}
      <Button type="submit" block disabled={pending}>
        {pending ? 'Ingresando…' : 'Ingresar'}
      </Button>
    </form>
  )
}
