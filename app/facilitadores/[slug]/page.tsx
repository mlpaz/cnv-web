import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { BadgeCheck, ExternalLink, FolderOpen, Globe, Mail, MapPin, Monitor } from 'lucide-react'
import PointsMapLazy from '@/components/PointsMapLazy'
import type { MapPoint } from '@/components/PointsMap'
import SocialIcon from '@/components/SocialIcon'
import ActivitySchedule from '@/components/ActivitySchedule'
import { sortByNextOccurrence } from '@/lib/schedule'
import FacilitatorAvatar from '@/components/FacilitatorAvatar'
import { Badge, ButtonLink, EmptyState, Panel, SectionTitle } from '@/components/ui'
import { getPublicProfileBySlug } from '@/db/facilitators/repository'
import { ACTIVITY_KIND_LABELS, ACTIVITY_KIND_PLURAL, CERTIFICATION_LABELS, MODALITY_LABELS } from '@/lib/constants'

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
  // Mapa de actividades: las presenciales/híbridas que tienen ubicación.
  const activityPoints: MapPoint[] = profile.workshops
    .filter((w) => w.latitude != null && w.longitude != null)
    .map((w) => ({
      href: `/facilitadores/${profile.slug}#actividad-${w.id}`,
      title: w.title,
      subtitle: [ACTIVITY_KIND_LABELS[w.kind], w.address, w.city].filter(Boolean).join(' · '),
      lat: w.latitude!,
      lng: w.longitude!,
      variant: w.kind === 'PRACTICA' ? ('practica' as const) : ('taller' as const),
    }))
  const hasTalleres = activityPoints.some((p) => p.variant === 'taller')
  const hasPracticas = activityPoints.some((p) => p.variant === 'practica')
  // La web se muestra por su dominio ("tusitio.com.ar"), sin protocolo ni "www.".
  const websiteLabel = profile.website ? new URL(profile.website).hostname.replace(/^www\./, '') : null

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
                <Badge variant={profile.isCnvcCertified ? 'primary' : 'neutral'}>
                  {profile.isCnvcCertified && <BadgeCheck size={12} aria-hidden />}
                  {profile.isCnvcCertified ? CERTIFICATION_LABELS.certified : CERTIFICATION_LABELS.experience}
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

          {activityPoints.length > 0 && (
            <section aria-labelledby="mapa-actividades">
              <SectionTitle className="mb-1">
                <span id="mapa-actividades">Dónde se hacen sus actividades</span>
              </SectionTitle>
              <div className="mb-3 flex flex-wrap gap-4 text-sm text-on-surface-variant">
                {hasTalleres && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-primary ring-2 ring-white" aria-hidden /> Talleres
                  </span>
                )}
                {hasPracticas && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-map-practica ring-2 ring-white" aria-hidden /> Prácticas
                  </span>
                )}
                <span>Tocá un punto para ver la actividad.</span>
              </div>
              <div className="h-[300px] overflow-hidden rounded-[var(--radius-card)] border border-outline-variant bg-surface sm:h-[340px]">
                <PointsMapLazy points={activityPoints} ariaLabel="Mapa de actividades" maxZoom={14} />
              </div>
            </section>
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
                      <article key={w.id} id={`actividad-${w.id}`} className="card scroll-mt-4 target:ring-2 target:ring-primary">
                        <div className="card-meta mb-1">
                          <span>{MODALITY_LABELS[w.modality]}</span>
                          {w.price && <span>· {w.price}</span>}
                        </div>
                        <h3 className="text-xl font-semibold">{w.title}</h3>
                        <div className="mt-2">
                          <ActivitySchedule activity={w} />
                        </div>
                        {w.modality === 'VIRTUAL' ? (
                          <p className="mt-2 flex items-center gap-1.5 text-sm text-on-surface-variant">
                            <Monitor size={15} aria-hidden /> Online
                          </p>
                        ) : (
                          (w.address || w.city || w.province) && (
                            <p className="mt-2 flex items-start gap-1.5 text-sm text-on-surface-variant">
                              <MapPin size={15} aria-hidden className="mt-0.5 shrink-0" />
                              {[w.address, w.city, w.province].filter(Boolean).join(', ')}
                            </p>
                          )
                        )}
                        <p className="prose-cnv mt-3 text-on-surface-variant">{w.description}</p>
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
          {(socials.length > 0 || profile.contactEmail || profile.website) && (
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
                {profile.website && (
                  <li>
                    <a className="nav-link -mx-2" href={profile.website} target="_blank" rel="noopener noreferrer nofollow">
                      <Globe size={18} aria-hidden className="shrink-0" /> {websiteLabel}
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
