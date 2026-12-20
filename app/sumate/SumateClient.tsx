'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { KeyRound, Send } from 'lucide-react'
import { Alert, Button, Field, Input, Select, Textarea, cx } from '@/components/ui'
import { PROVINCES } from '@/lib/constants'
import { submitApplicationAction, type ApplyState } from './actions'

const PROVINCE_OPTIONS = PROVINCES.map((p) => ({ value: p, label: p }))

/** Campos de la solicitud que se guardan mientras la persona va y vuelve de Google. */
const DRAFT_FIELDS = ['fullName', 'phone', 'city', 'province', 'motivation', 'experience'] as const
const DRAFT_KEY = 'cnv:sumate-draft'
/** Un borrador más viejo que esto se descarta (no se envía solo días después). */
const DRAFT_TTL_MS = 30 * 60 * 1000

type AccountMode = 'password' | 'google'

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

function saveDraft(form: HTMLFormElement) {
  const data = new FormData(form)
  const draft: Record<string, string> = {}
  for (const k of DRAFT_FIELDS) draft[k] = String(data.get(k) ?? '')
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), draft }))
  } catch {
    // Sin storage (modo privado estricto): al volver tendrá que completar de nuevo.
  }
}

function takeDraft(): Record<string, string> | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    sessionStorage.removeItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { savedAt?: number; draft?: Record<string, string> }
    if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_TTL_MS) return null
    return parsed.draft ?? null
  } catch {
    return null
  }
}

export default function SumateClient({ isLoggedIn, defaultName }: { isLoggedIn: boolean; defaultName: string }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [state, formAction, pending] = useActionState<ApplyState, FormData>(submitApplicationAction, { ok: false })
  const [mode, setMode] = useState<AccountMode>('password')
  const [redirecting, setRedirecting] = useState(false)
  const [restored, setRestored] = useState(false)
  const credentials = useRef<{ email: string; password: string } | null>(null)
  const e = state.errors ?? {}

  // Volvió de Google con sesión: restauramos lo que había cargado y enviamos.
  useEffect(() => {
    if (!isLoggedIn || !formRef.current) return
    const draft = takeDraft()
    if (!draft) return
    const form = formRef.current
    for (const k of DRAFT_FIELDS) {
      const el = form.elements.namedItem(k) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null
      if (el && draft[k]) el.value = draft[k]
    }
    setRestored(true)
    form.requestSubmit()
  }, [isLoggedIn])

  useEffect(() => {
    if (!state.ok) return
    if (state.signInWithCredentials && credentials.current) {
      // Cuenta recién creada: entramos con lo que cargó y mostramos el estado de la solicitud.
      signIn('credentials', { ...credentials.current, redirect: false }).then(() => {
        credentials.current = null
        router.refresh()
      })
    } else {
      router.refresh()
    }
  }, [state, router])

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    if (isLoggedIn) return
    if (mode === 'google') {
      // Validación nativa del navegador antes de irse a Google.
      ev.preventDefault()
      if (!ev.currentTarget.reportValidity()) return
      saveDraft(ev.currentTarget)
      setRedirecting(true)
      signIn('google', { callbackUrl: '/sumate' })
      return
    }
    const form = new FormData(ev.currentTarget)
    credentials.current = { email: String(form.get('email') ?? ''), password: String(form.get('password') ?? '') }
  }

  const busy = pending || redirecting
  const toggleBtn = (value: AccountMode) =>
    cx(
      'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors',
      mode === value ? 'bg-primary text-on-primary shadow-[var(--shadow-soft)]' : 'text-on-surface-variant hover:text-primary'
    )

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="card card--organic space-y-5">
      <h2 className="text-2xl font-semibold">Solicitud para sumarte</h2>

      {restored && pending && <Alert variant="info">Ya ingresaste con Google. Enviando tu solicitud…</Alert>}

      {!isLoggedIn && (
        <div className="space-y-4 rounded-2xl bg-surface-container p-4">
          <div>
            <span className="field-label" id="account-mode-label">
              ¿Cómo querés ingresar después?
            </span>
            <div
              role="radiogroup"
              aria-labelledby="account-mode-label"
              className="flex gap-1 rounded-full border border-outline-variant bg-surface p-1"
            >
              <button type="button" role="radio" aria-checked={mode === 'password'} className={toggleBtn('password')} onClick={() => setMode('password')}>
                <KeyRound size={16} aria-hidden /> Email y contraseña
              </button>
              <button type="button" role="radio" aria-checked={mode === 'google'} className={toggleBtn('google')} onClick={() => setMode('google')}>
                <GoogleIcon /> Cuenta de Google
              </button>
            </div>
          </div>

          {mode === 'password' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email *" htmlFor="email" error={e.email}>
                <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!e.email} />
              </Field>
              <Field label="Contraseña *" htmlFor="password" error={e.password} hint="Mínimo 8 caracteres.">
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  aria-invalid={!!e.password}
                />
              </Field>
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">
              Completá el formulario y, al enviarlo, te vamos a pedir que ingreses con Google. Usamos el email de esa cuenta
              para tu solicitud y no necesitás contraseña.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre y apellido *" htmlFor="fullName" error={e.fullName}>
          <Input id="fullName" name="fullName" defaultValue={defaultName} autoComplete="name" required minLength={2} aria-invalid={!!e.fullName} />
        </Field>
        <Field label="Teléfono (opcional)" htmlFor="phone" error={e.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Ciudad *" htmlFor="city" error={e.city}>
          <Input id="city" name="city" autoComplete="address-level2" required minLength={2} aria-invalid={!!e.city} />
        </Field>
        <Field label="Provincia *" htmlFor="province" error={e.province}>
          <Select id="province" name="province" defaultValue="" placeholder="Elegí una provincia" options={PROVINCE_OPTIONS} required />
        </Field>
      </div>

      <Field
        label="¿Por qué te querés sumar? *"
        htmlFor="motivation"
        error={e.motivation}
        hint="Contanos qué te mueve a sumarte a la red y qué te gustaría ofrecer (mínimo 40 caracteres)."
      >
        <Textarea id="motivation" name="motivation" required minLength={40} rows={5} aria-invalid={!!e.motivation} />
      </Field>

      <Field
        label="Tu recorrido con la CNV (opcional)"
        htmlFor="experience"
        error={e.experience}
        hint="Formaciones, certificaciones, grupos que coordinás, otras disciplinas que integrás…"
      >
        <Textarea id="experience" name="experience" rows={4} />
      </Field>

      {state.message && <Alert variant="error">{state.message}</Alert>}
      {Object.keys(e).length > 0 && !state.message && <Alert variant="error">Revisá los campos marcados.</Alert>}

      <Button type="submit" disabled={busy}>
        {!isLoggedIn && mode === 'google' ? <GoogleIcon /> : <Send size={18} aria-hidden />}
        {redirecting
          ? 'Yendo a Google…'
          : pending
            ? 'Enviando…'
            : !isLoggedIn && mode === 'google'
              ? 'Continuar con Google y enviar'
              : 'Enviar solicitud'}
      </Button>
    </form>
  )
}
