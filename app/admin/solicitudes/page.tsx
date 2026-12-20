import Link from 'next/link'
import { Suspense } from 'react'
import { Mail, MapPin, Phone } from 'lucide-react'
import { Badge, EmptyState, PageHeader, Panel, SkeletonCardGrid } from '@/components/ui'
import { requireAdmin } from '@/lib/auth-helpers'
import { requiredApprovals } from '@/lib/constants'
import { listApplications } from '@/db/applications/repository'
import type { ApplicationStatus } from '@/lib/generated/prisma/enums'
import ApplicationActions from './ApplicationActions'

export const metadata = { title: 'Solicitudes' }
export const dynamic = 'force-dynamic'

const TABS: { status: ApplicationStatus; label: string; param: string }[] = [
  { status: 'PENDING', label: 'Pendientes', param: 'pendientes' },
  { status: 'APPROVED', label: 'Aprobadas', param: 'aprobadas' },
  { status: 'REJECTED', label: 'Rechazadas', param: 'rechazadas' },
]

async function ApplicationsList({ status }: { status: ApplicationStatus }) {
  const admin = await requireAdmin()
  const applications = await listApplications(status)
  const required = requiredApprovals()

  if (applications.length === 0) {
    return <EmptyState title={status === 'PENDING' ? 'No hay solicitudes pendientes' : 'No hay solicitudes en esta lista'} />
  }

  return (
    <div className="grid gap-4">
      {applications.map((a) => {
        const approvals = a.reviews.filter((r) => r.decision === 'APPROVE')
        const myReview = a.reviews.find((r) => r.adminId === admin.id)
        return (
          <Panel as="article" key={a.id}>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="min-w-0">
                <div className="card-meta mb-1">
                  <span>Enviada el {a.createdAt.toLocaleDateString('es-AR')}</span>
                  {a.decidedAt && <span>· Resuelta el {a.decidedAt.toLocaleDateString('es-AR')}</span>}
                </div>
                <h2 className="text-xl font-semibold">{a.fullName}</h2>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-on-surface-variant">
                  <li className="flex items-center gap-1">
                    <Mail size={14} aria-hidden /> <a href={`mailto:${a.email}`} className="hover:text-primary">{a.email}</a>
                  </li>
                  {a.phone && (
                    <li className="flex items-center gap-1">
                      <Phone size={14} aria-hidden /> {a.phone}
                    </li>
                  )}
                  <li className="flex items-center gap-1">
                    <MapPin size={14} aria-hidden /> {a.city}, {a.province}
                  </li>
                </ul>
                <h3 className="field-label mt-4">Por qué se quiere sumar</h3>
                <p className="prose-cnv">{a.motivation}</p>
                {a.experience && (
                  <>
                    <h3 className="field-label mt-4">Recorrido</h3>
                    <p className="prose-cnv">{a.experience}</p>
                  </>
                )}
              </div>
              <div className="space-y-4 rounded-2xl bg-surface-container p-4">
                <div>
                  <h3 className="field-label">Revisiones</h3>
                  {status === 'PENDING' && (
                    <p className="text-sm font-semibold text-tertiary">
                      Aprobaciones: {approvals.length} de {required}
                    </p>
                  )}
                  {a.reviews.length === 0 ? (
                    <p className="text-sm text-on-surface-variant">Nadie la revisó todavía.</p>
                  ) : (
                    <ul className="mt-1 space-y-2 text-sm">
                      {a.reviews.map((r) => (
                        <li key={r.id}>
                          <Badge variant={r.decision === 'APPROVE' ? 'positive' : 'danger'}>
                            {r.decision === 'APPROVE' ? 'Aprobó' : 'Rechazó'}
                          </Badge>{' '}
                          <span className="font-semibold">{r.admin.name || r.admin.email}</span>
                          {r.comment && <p className="mt-0.5 text-on-surface-variant">“{r.comment}”</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {status === 'PENDING' &&
                  (a.userId === admin.id ? (
                    <p className="text-sm text-on-surface-variant">Es tu propia solicitud: la tiene que revisar otra persona.</p>
                  ) : (
                    <ApplicationActions applicationId={a.id} alreadyApproved={myReview?.decision === 'APPROVE'} />
                  ))}
              </div>
            </div>
          </Panel>
        )
      })}
    </div>
  )
}

export default async function SolicitudesPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams
  const current = TABS.find((t) => t.param === estado) ?? TABS[0]

  return (
    <>
      <PageHeader
        kicker="Administración"
        title="Solicitudes de facilitadores"
        subtitle={
          requiredApprovals() > 1
            ? `Cada solicitud necesita ${requiredApprovals()} aprobaciones de admins distintos. Un rechazo la cierra.`
            : 'Al aprobar una solicitud, la persona pasa a ser facilitador/a y puede completar su perfil.'
        }
      />
      <nav aria-label="Estado" className="mb-6 flex flex-wrap gap-1 border-b border-outline-variant pb-2">
        {TABS.map((t) => (
          <Link
            key={t.param}
            href={`/admin/solicitudes?estado=${t.param}`}
            className="nav-link"
            aria-current={t.param === current.param ? 'page' : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <Suspense key={current.status} fallback={<SkeletonCardGrid count={2} />}>
        <ApplicationsList status={current.status} />
      </Suspense>
    </>
  )
}
