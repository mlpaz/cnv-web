import { Suspense } from 'react'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Alert, ButtonLink, Panel, SkeletonForm } from '@/components/ui'
import { getUser } from '@/lib/auth-helpers'
import { requiredApprovals } from '@/lib/constants'
import { countApprovals, getLatestApplicationForUser } from '@/db/applications/repository'
import SumateClient from './SumateClient'

export const metadata = { title: 'Sumate como facilitador/a' }
export const dynamic = 'force-dynamic'

async function ApplicationSection() {
  const user = await getUser()

  if (user?.role === 'FACILITATOR') {
    return (
      <Panel variant="highlight">
        <h2 className="flex items-center gap-2 text-2xl font-semibold text-on-primary-container">
          <CheckCircle2 aria-hidden /> Ya sos parte de la red
        </h2>
        <p className="mt-2">Desde tu panel podés completar tu perfil y publicar tus talleres.</p>
        <ButtonLink href="/panel" className="mt-4">
          Ir a mi panel
        </ButtonLink>
      </Panel>
    )
  }

  const latest = user ? await getLatestApplicationForUser(user.id) : null

  if (latest?.status === 'PENDING') {
    const approvals = await countApprovals(latest.id)
    const required = requiredApprovals()
    return (
      <Panel variant="organic">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <Clock className="text-tertiary" aria-hidden /> Tu solicitud está en revisión
        </h2>
        <p className="mt-2 text-on-surface-variant">
          La enviaste el {latest.createdAt.toLocaleDateString('es-AR')}. Cuando el equipo la apruebe vas a poder entrar a tu
          panel para completar tu perfil y cargar tus talleres.
        </p>
        {required > 1 && (
          <p className="mt-3 text-sm font-semibold text-tertiary">
            Aprobaciones: {approvals} de {required}
          </p>
        )}
      </Panel>
    )
  }

  return (
    <div className="space-y-4">
      {latest?.status === 'REJECTED' && (
        <Alert variant="warning">
          <span className="flex items-center gap-2">
            <XCircle size={18} aria-hidden /> Tu solicitud anterior no fue aprobada. Si querés, podés enviar una nueva.
          </span>
        </Alert>
      )}
      <SumateClient isLoggedIn={!!user} defaultName={latest?.fullName ?? user?.name ?? ''} />
    </div>
  )
}

export default function SumatePage() {
  return (
    <div className="hero-bg">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <div>
            <span className="kicker mb-2">Para facilitadores y referentes</span>
            <h1 className="page-title">Sumate a la red y compartí tus espacios</h1>
            <p className="page-lede">
              Si facilitás talleres, coordinás un grupo de práctica o acompañás procesos desde la Comunicación Noviolenta,
              contanos de vos. El equipo revisa cada solicitud y, cuando se aprueba, tu perfil aparece en el buscador.
            </p>
          </div>
          <Panel>
            <h2 className="text-lg font-semibold">Cómo sigue</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-on-surface-variant">
              <li>Enviás tu solicitud con tus datos y por qué te querés sumar.</li>
              <li>El equipo de admins la revisa.</li>
              <li>Con la aprobación, entrás a tu panel: foto, resumen, materiales, redes y talleres.</li>
            </ol>
          </Panel>
          <Panel className="border-transparent bg-tertiary-container text-on-tertiary-container">
            <h2 className="text-lg font-semibold text-on-tertiary-container">Transparencia</h2>
            <p className="mt-1 text-sm">
              Distinguimos entre Formadores Certificados por el CNVC y quienes comparten CNV desde su propia formación y
              experiencia. Vas a poder indicarlo en tu perfil.
            </p>
          </Panel>
        </div>
        <Suspense fallback={<SkeletonForm fields={6} />}>
          <ApplicationSection />
        </Suspense>
      </div>
    </div>
  )
}
