import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { ExternalLink, FolderOpen, Mail, MapPin } from 'lucide-react'
import SocialIcon from '@/components/SocialIcon'
import ActivitySchedule from '@/components/ActivitySchedule'
import { sortByNextOccurrence } from '@/lib/schedule'
import FacilitatorAvatar from '@/components/FacilitatorAvatar'
import { Badge, ButtonLink, EmptyState, Panel, SectionTitle } from '@/components/ui'
import { getPublicProfileBySlug } from '@/db/facilitators/repository'
import { ACTIVITY_KIND_PLURAL, CERTIFICATION_LABELS, MODALITY_LABELS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

// Una sola consulta por request aunque la usen generateMetadata y la página.
const getProfile = cache((slug: string) => getPublicProfileBySlug(slug))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const profile = await getProfile((await params).slug)
  if (!profile) return { title: 'Perfil no encontrado' }
  return {
    title: profile.displayName,
    description: profile.headline ?? `Perfil de ${profile.displayName}, facilitador/a de Comunicación Noviolenta.`,
  }
}

const SOCIALS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
] as const

export default async function FacilitatorProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const profile = await getProfile((await params).slug)
  if (!profile) notFound()

  const place = [profile.city, profile.province].filter(Boolean).join(', ')
  const socials = SOCIALS.filter((s) => profile[s.key])

  return (
    <div className="container-page py-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <FacilitatorAvatar name={profile.displayName} photoId={profile.photoId} size={128} className="shadow-[var(--shadow-soft)]" />
            <div className="min-w-0">
              <span className="kicker mb-1">Facilitador/a de CNV</span>
              <h1 className="page-title">{profile.displayName}</h1>
              {profile.headline && <p className="page-lede mt-1">{profile.headline}</p>}
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant={profile.certification === 'CNVC_CERTIFIED' ? 'primary' : 'neutral'}>
                  {CERTIFICATION_LABELS[profile.certification]}
                </Badge>
                {place && (
                  <Badge>
                    <MapPin size={12} aria-hidden /> {place}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {profile.summary && (
            <Panel>
              <SectionTitle className="mb-3">Sobre mí</SectionTitle>
              <div className="prose-cnv text-on-surface-variant">{profile.summary}</div>
            </Panel>
          )}

          {profile.workshops.length === 0 ? (
            <section>
              <SectionTitle className="mb-4">Talleres y prácticas</SectionTitle>
              <EmptyState title="Sin actividades publicadas por ahora" description="Escribile para consultar por próximas fechas." />
            </section>
          ) : (
            (['PRACTICA', 'TALLER'] as const).map((kind) => {
              const items = sortByNextOccurrence(profile.workshops.filter((w) => w.kind === kind))
              if (items.length === 0) return null
              return (
                <section key={kind}>
                  <SectionTitle className="mb-1">{ACTIVITY_KIND_PLURAL[kind]}</SectionTitle>
                  <p className="mb-4 text-sm text-on-surface-variant">
                    {kind === 'PRACTICA'
                      ? 'Círculos de práctica: encuentros recurrentes para sostener la práctica.'
                      : 'Propuestas con una cantidad definida de encuentros.'}
                  </p>
                  <div className="grid gap-4">
                    {items.map((w) => (
                      <article key={w.id} className="card">
                        <div className="card-meta mb-1">
                          <span>{MODALITY_LABELS[w.modality]}</span>
                          {w.city && <span>· {w.city}</span>}
                          {w.price && <span>· {w.price}</span>}
                        </div>
                        <h3 className="text-xl font-semibold">{w.title}</h3>
                        <div className="mt-2">
                          <ActivitySchedule activity={w} />
                        </div>
                        <p className="prose-cnv mt-3 text-on-surface-variant">{w.description}</p>
                        {w.address && <p className="mt-2 text-sm text-on-surface-variant">{w.address}</p>}
                        {w.signupUrl && (
                          <ButtonLink
                            href={w.signupUrl}
                            size="sm"
                            variant="outline"
                            className="mt-3"
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                          >
                            Inscribirme <ExternalLink size={14} aria-hidden />
                          </ButtonLink>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )
            })
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          {profile.materialsUrl && (
            <Panel variant="highlight">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-on-primary-container">
                <FolderOpen size={20} aria-hidden /> Materiales
              </h2>
              <p className="mt-1 text-sm">Recursos, lecturas y guías que comparte {profile.displayName.split(' ')[0]}.</p>
              <ButtonLink
                href={profile.materialsUrl}
                size="sm"
                className="mt-3"
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                Abrir carpeta en Drive <ExternalLink size={14} aria-hidden />
              </ButtonLink>
            </Panel>
          )}
          {(socials.length > 0 || profile.contactEmail) && (
            <Panel>
              <h2 className="text-lg font-semibold">Contacto y redes</h2>
              <ul className="mt-2 space-y-1">
                {profile.contactEmail && (
                  <li>
                    <a className="nav-link -mx-2" href={`mailto:${profile.contactEmail}`}>
                      <Mail size={18} aria-hidden className="shrink-0" /> {profile.contactEmail}
                    </a>
                  </li>
                )}
                {socials.map((s) => (
                  <li key={s.key}>
                    <a className="nav-link -mx-2" href={profile[s.key]!} target="_blank" rel="noopener noreferrer nofollow">
                      <SocialIcon network={s.key} /> {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <ButtonLink href="/" variant="ghost">
            ← Volver al buscador
          </ButtonLink>
        </aside>
      </div>
    </div>
  )
}
