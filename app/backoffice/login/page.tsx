import Link from 'next/link'
import { Panel } from '@/components/ui'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { safeRedirectPath } from '@/lib/urls'
import LoginClient from './LoginClient'

export const metadata = { title: 'Ingresar' }

const ERRORS: Record<string, string> = {
  CredentialsSignin: 'Email o contraseña incorrectos.',
  RATE_LIMITED: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  AccessDenied: 'No pudimos validar tu cuenta de Google (el email tiene que estar verificado).',
  OAuthSignin: 'No pudimos conectar con Google. Probá de nuevo.',
  OAuthCallback: 'No pudimos conectar con Google. Probá de nuevo.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string; error?: string }> }) {
  const sp = await searchParams
  const redirectTo = safeRedirectPath(sp.redirect, '/')
  const initialError = sp.error ? (ERRORS[sp.error] ?? 'No pudimos iniciar sesión. Probá de nuevo.') : null

  return (
    <div className="hero-bg">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 md:items-center">
        <div>
          <span className="kicker mb-2">Espacio personal</span>
          <h1 className="page-title">Ingresá a tu cuenta</h1>
          <p className="page-lede">
            Si facilitás CNV, desde tu panel podés completar tu perfil y publicar tus talleres. Si todavía no tenés cuenta,{' '}
            <Link href="/sumate" className="font-semibold text-primary underline underline-offset-4">
              sumate a la red
            </Link>
            .
          </p>
        </div>
        <Panel variant="organic" className="mx-auto w-full max-w-md">
          <h2 className="mb-4 text-2xl font-semibold">Iniciar sesión</h2>
          <GoogleSignInButton callbackUrl={redirectTo} />
          <div className="my-5 flex items-center gap-3 text-sm text-on-surface-variant">
            <span className="h-px flex-1 bg-outline-variant" /> o con tu email <span className="h-px flex-1 bg-outline-variant" />
          </div>
          <LoginClient redirectTo={redirectTo} initialError={initialError} />
        </Panel>
      </div>
    </div>
  )
}
