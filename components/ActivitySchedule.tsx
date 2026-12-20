import { CalendarDays, Repeat } from 'lucide-react'
import { cx } from '@/components/ui'
import { formatRecurring, formatSession, nextOccurrence, type ScheduleFields } from '@/lib/schedule'

/**
 * Fechas y horarios de un taller o práctica. Sin hooks: sirve en server y en
 * client components. `compact` muestra solo el resumen (lista del panel).
 */
export default function ActivitySchedule({ activity, compact = false }: { activity: ScheduleFields; compact?: boolean }) {
  const now = new Date()

  if (activity.scheduleType === 'RECURRING') {
    const text = formatRecurring(activity, now)
    if (!text) return null
    return (
      <p className="flex items-center gap-1.5 text-sm font-semibold text-tertiary">
        <Repeat size={15} aria-hidden /> {text}
      </p>
    )
  }

  const sessions = activity.sessions
  if (sessions.length === 0) return null
  const next = nextOccurrence(activity, now)
  const finished = !next
  const count = `${sessions.length} ${sessions.length === 1 ? 'encuentro' : 'encuentros'}`

  if (compact) {
    return (
      <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
        <CalendarDays size={14} aria-hidden />
        {count}
        {finished ? ' · finalizado' : ` · próximo: ${formatSession(sessions.find((s) => s.startsAt.getTime() === next.getTime())!)}`}
      </p>
    )
  }

  return (
    <div className="text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-tertiary">
        <CalendarDays size={15} aria-hidden /> {count}
        {finished && <span className="font-normal text-on-surface-variant">· finalizado</span>}
      </p>
      <ol className="mt-1.5 space-y-0.5 pl-6">
        {sessions.map((s, i) => {
          const past = s.startsAt.getTime() < now.getTime()
          const isNext = next != null && s.startsAt.getTime() === next.getTime()
          return (
            <li key={i} className={cx('tabular-nums', past ? 'text-on-surface-variant/60 line-through' : 'text-on-surface', isNext && 'font-semibold')}>
              <span className="mr-1.5 font-label text-xs text-tertiary">{i + 1}.</span>
              {formatSession(s)}
              {isNext && <span className="chip chip--positive ml-2 align-middle">Próximo</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
