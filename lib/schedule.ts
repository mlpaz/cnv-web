/**
 * Fechas y horarios de talleres y prácticas. Todo se carga y se muestra en
 * hora de Argentina (UTC-3, sin horario de verano); en la base van como
 * timestamps UTC (sesiones) o "HH:MM" (recurrentes).
 */

export const AR_TZ = 'America/Argentina/Buenos_Aires'
const AR_OFFSET = '-03:00'

export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const
/** Orden para los selects: lunes primero. */
export const WEEKDAY_OPTIONS = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ value: String(d), label: WEEKDAYS[d] }))

export const MAX_SESSIONS = 30

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isTime(v: string) {
  return TIME_RE.test(v)
}

export function isDate(v: string) {
  if (!DATE_RE.test(v)) return false
  const d = new Date(`${v}T12:00:00${AR_OFFSET}`)
  return !Number.isNaN(d.getTime()) && toArDate(d) === v
}

/** "2026-01-06" + "19:00" (hora AR) → Date */
export function arDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${AR_OFFSET}`)
}

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: AR_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function arParts(d: Date) {
  const p = Object.fromEntries(partsFormat.formatToParts(d).map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** Date → "YYYY-MM-DD" en hora AR */
export function toArDate(d: Date) {
  return arParts(d).date
}

/** Date → "HH:MM" en hora AR */
export function toArTime(d: Date) {
  return arParts(d).time
}

/** Columna @db.Date (medianoche UTC) → "YYYY-MM-DD" sin correrse de día. */
export function dbDateToString(d: Date) {
  return d.toISOString().slice(0, 10)
}

/** "YYYY-MM-DD" → Date para una columna @db.Date. */
export function stringToDbDate(v: string) {
  return new Date(`${v}T00:00:00.000Z`)
}

/** Suma días a "YYYY-MM-DD". */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00${AR_OFFSET}`)
  d.setUTCDate(d.getUTCDate() + days)
  return toArDate(d)
}

const sessionDateFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: AR_TZ,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const longDateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'long' })

export function timeRange(start: string, end?: string | null) {
  return end ? `${start} a ${end} hs` : `${start} hs`
}

/** "mar 6 ene · 19:00 a 21:00 hs" */
export function formatSession(s: { startsAt: Date; endsAt: Date | null }) {
  return `${sessionDateFormat.format(s.startsAt)} · ${timeRange(toArTime(s.startsAt), s.endsAt ? toArTime(s.endsAt) : null)}`
}

export type ScheduleFields = {
  scheduleType: 'RECURRING' | 'SESSIONS'
  recurringWeekday: number | null
  recurringStartTime: string | null
  recurringEndTime: string | null
  recurringSince: Date | null
  sessions: { startsAt: Date; endsAt: Date | null }[]
}

/** "Todos los martes · 19:00 a 21:00 hs · desde el 6 de enero" */
export function formatRecurring(w: ScheduleFields, now = new Date()) {
  if (w.recurringWeekday == null || !w.recurringStartTime) return null
  const day = WEEKDAYS[w.recurringWeekday].toLowerCase()
  const plural = day.endsWith('s') ? day : `${day}s`
  let text = `Todos los ${plural} · ${timeRange(w.recurringStartTime, w.recurringEndTime)}`
  if (w.recurringSince && dbDateToString(w.recurringSince) > toArDate(now)) {
    text += ` · desde el ${longDateFormat.format(w.recurringSince)}`
  }
  return text
}

/** Próximo encuentro (para ordenar y destacar). null si ya terminó o no tiene fechas. */
export function nextOccurrence(w: ScheduleFields, now = new Date()): Date | null {
  if (w.scheduleType === 'SESSIONS') {
    return w.sessions.map((s) => s.startsAt).find((d) => d.getTime() >= now.getTime()) ?? null
  }
  if (w.recurringWeekday == null || !w.recurringStartTime) return null
  const today = toArDate(now)
  const since = w.recurringSince ? dbDateToString(w.recurringSince) : today
  let date = since > today ? since : today
  for (let i = 0; i < 8; i++) {
    const candidate = arDateTime(date, w.recurringStartTime)
    const weekday = new Date(`${date}T12:00:00${AR_OFFSET}`).getUTCDay()
    if (weekday === w.recurringWeekday && candidate.getTime() >= now.getTime()) return candidate
    date = addDays(date, 1)
  }
  return null
}

/** Ordena actividades: primero las que tienen próximo encuentro (más cercano primero). */
export function sortByNextOccurrence<T extends ScheduleFields>(items: T[], now = new Date()) {
  return items
    .map((w) => ({ w, next: nextOccurrence(w, now) }))
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity))
    .map((x) => x.w)
}
