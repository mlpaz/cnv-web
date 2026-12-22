import Link from 'next/link'
import { MapPin, Monitor } from 'lucide-react'
import FacilitatorAvatar from '@/components/FacilitatorAvatar'
import ActivitySchedule from '@/components/ActivitySchedule'
import { Badge } from '@/components/ui'
import { ACTIVITY_KIND_LABELS, MODALITY_LABELS } from '@/lib/constants'
import { formatDistance } from '@/lib/geo'
import type { ActivityCardData } from '@/db/workshops/repository'

/** Ancla de una actividad dentro del perfil de su facilitador. */
export function activityHref(a: { id: string; profile: { slug: string } }) {
  return `/facilitadores/${a.profile.slug}#actividad-${a.id}`
}

/** Tarjeta de taller o práctica en el buscador (modo "Actividades"). */
export default function ActivityCard({ a }: { a: ActivityCardData }) {
  const place = [a.address, a.city, a.province].filter(Boolean).join(', ')
  return (
    <article className="card card--interactive relative flex h-full flex-col gap-2.5">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant={a.kind === 'PRACTICA' ? 'positive' : 'primary'}>{ACTIVITY_KIND_LABELS[a.kind]}</Badge>
        <Badge variant="tertiary">{MODALITY_LABELS[a.modality]}</Badge>
      </div>
      <h3 className="text-lg font-semibold leading-snug">
        {/* El link cubre toda la tarjeta (after:absolute) */}
        <Link href={activityHref(a)} className="after:absolute after:inset-0 hover:text-primary">
          {a.title}
        </Link>
      </h3>
      <ActivitySchedule activity={a} compact />
      {a.modality === 'VIRTUAL' ? (
        <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
          <Monitor size={14} aria-hidden /> Online
        </p>
      ) : (
        place && (
          <p className="flex items-start gap-1.5 text-sm text-on-surface-variant">
            <MapPin size={14} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              {place}
              {a.distanceKm != null && <span className="font-semibold text-tertiary"> · {formatDistance(a.distanceKm)}</span>}
            </span>
          </p>
        )
      )}
      {a.price && <p className="text-sm font-semibold text-on-surface">{a.price}</p>}
      <div className="mt-auto flex items-center gap-2 border-t border-outline-variant pt-3 text-sm">
        <FacilitatorAvatar name={a.profile.displayName} photoId={a.profile.photoId} size={28} />
        <span className="text-on-surface-variant">
          con <span className="font-semibold text-on-surface">{a.profile.displayName}</span>
        </span>
      </div>
    </article>
  )
}
