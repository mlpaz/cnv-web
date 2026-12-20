import Link from 'next/link'
import { MapPin, CalendarDays, Repeat } from 'lucide-react'
import FacilitatorAvatar from '@/components/FacilitatorAvatar'
import { Badge } from '@/components/ui'
import { CERTIFICATION_LABELS } from '@/lib/constants'
import { formatDistance } from '@/lib/geo'
import type { FacilitatorCardData } from '@/db/facilitators/repository'

export default function FacilitatorCard({ f }: { f: FacilitatorCardData }) {
  const place = [f.city, f.province].filter(Boolean).join(', ')
  return (
    <article className="card card--interactive relative flex h-full flex-col gap-3">
      <div className="flex items-center gap-3">
        <FacilitatorAvatar name={f.displayName} photoId={f.photoId} />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">
            {/* El link cubre toda la tarjeta (after:absolute) */}
            <Link href={`/facilitadores/${f.slug}`} className="after:absolute after:inset-0 hover:text-primary">
              {f.displayName}
            </Link>
          </h3>
          {place && (
            <p className="flex items-center gap-1 text-sm text-on-surface-variant">
              <MapPin size={14} aria-hidden /> {place}
              {f.distanceKm != null && <span className="font-semibold text-tertiary"> · {formatDistance(f.distanceKm)}</span>}
            </p>
          )}
        </div>
      </div>
      {f.headline && <p className="line-clamp-2 text-[0.95rem] text-on-surface-variant">{f.headline}</p>}
      <div className="mt-auto flex flex-wrap gap-1.5">
        <Badge variant={f.certification === 'CNVC_CERTIFIED' ? 'primary' : 'neutral'}>
          {CERTIFICATION_LABELS[f.certification]}
        </Badge>
        {f.offersPresencial && <Badge variant="tertiary">Presencial</Badge>}
        {f.offersVirtual && <Badge variant="tertiary">Virtual</Badge>}
        {f.tallerCount > 0 && (
          <Badge variant="positive">
            <CalendarDays size={12} aria-hidden /> {f.tallerCount} {f.tallerCount === 1 ? 'taller' : 'talleres'}
          </Badge>
        )}
        {f.practicaCount > 0 && (
          <Badge variant="positive">
            <Repeat size={12} aria-hidden /> {f.practicaCount} {f.practicaCount === 1 ? 'práctica' : 'prácticas'}
          </Badge>
        )}
      </div>
    </article>
  )
}
