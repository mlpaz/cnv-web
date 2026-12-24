import { z } from 'zod'
import { PROVINCES } from '@/lib/constants'
import { normalizeUrl } from '@/lib/urls'
import { arDateTime, isDate, isTime, MAX_SESSIONS, stringToDbDate } from '@/lib/schedule'

/** Texto opcional: '' → null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null)

const optionalUrl = z
  .string()
  .optional()
  .transform((v, ctx) => {
    try {
      return normalizeUrl(v)
    } catch {
      ctx.addIssue({ code: 'custom', message: 'El link no es válido.' })
      return z.NEVER
    }
  })

const province = z.enum(PROVINCES, { message: 'Elegí una provincia.' })
const modality = z.enum(['PRESENCIAL', 'VIRTUAL', 'HIBRIDO'], { message: 'Elegí una modalidad.' })

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('El email no es válido.'))
export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(128, 'La contraseña es demasiado larga.')

/** Datos de la solicitud para sumarse como facilitador. */
export const applicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Ingresá tu nombre y apellido.').max(120),
  phone: optionalText(40),
  city: z.string().trim().min(2, 'Ingresá tu ciudad.').max(120),
  province,
  motivation: z
    .string()
    .trim()
    .min(40, 'Contanos un poco más (al menos 40 caracteres).')
    .max(3000, 'Máximo 3000 caracteres.'),
  experience: optionalText(3000),
})

/** Cambio de contraseña desde el menú de usuario. `current` es opcional: las cuentas solo-Google no tienen. */
export const changePasswordSchema = z
  .object({
    current: z.string().max(128).optional().default(''),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden.' })

/** Cuenta nueva (usuario + contraseña) que se crea junto con la solicitud. */
export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

const coordinate = (min: number, max: number) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || v.trim() === '') return null
      const n = Number(v)
      if (!Number.isFinite(n) || n < min || n > max) {
        ctx.addIssue({ code: 'custom', message: 'Ubicación inválida.' })
        return z.NEVER
      }
      return n
    })

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'Ingresá tu nombre.').max(120),
  headline: optionalText(160),
  summary: optionalText(5000),
  materialsUrl: optionalUrl,
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null
      if (!z.email().safeParse(v).success) {
        ctx.addIssue({ code: 'custom', message: 'El email no es válido.' })
        return z.NEVER
      }
      return v
    }),
  website: optionalUrl,
  instagram: optionalUrl,
  facebook: optionalUrl,
  youtube: optionalUrl,
  city: optionalText(120),
  province: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(province.nullable()),
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  /** "true" = Formador/a certificado/a CNVC; cualquier otro valor = comparte desde su experiencia. */
  isCnvcCertified: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  isPublished: z
    .string()
    .optional()
    .transform((v) => v === 'on' || v === 'true'),
})

const time = (label: string) =>
  z.string().trim().refine(isTime, `${label}: usá el formato HH:MM.`)

const optionalTime = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null))
  .refine((v) => v === null || isTime(v), 'Usá el formato HH:MM.')

/** Encuentros con fecha: llegan como JSON en el campo `sessions`. */
const sessionsField = z
  .string()
  .optional()
  .transform((raw, ctx) => {
    let list: unknown
    try {
      list = JSON.parse(raw || '[]')
    } catch {
      ctx.addIssue({ code: 'custom', message: 'No pudimos leer los encuentros.' })
      return z.NEVER
    }
    const parsed = z
      .array(z.object({ date: z.string(), start: z.string(), end: z.string().optional().default('') }))
      .max(MAX_SESSIONS, `Máximo ${MAX_SESSIONS} encuentros.`)
      .safeParse(list)
    if (!parsed.success) {
      ctx.addIssue({ code: 'custom', message: parsed.error.issues[0]?.message ?? 'Encuentros inválidos.' })
      return z.NEVER
    }
    const out: { startsAt: Date; endsAt: Date | null }[] = []
    for (const [i, s] of parsed.data.entries()) {
      const n = i + 1
      if (!isDate(s.date)) {
        ctx.addIssue({ code: 'custom', message: `Encuentro ${n}: elegí una fecha.` })
        return z.NEVER
      }
      if (!isTime(s.start)) {
        ctx.addIssue({ code: 'custom', message: `Encuentro ${n}: elegí la hora de inicio.` })
        return z.NEVER
      }
      if (s.end && (!isTime(s.end) || s.end <= s.start)) {
        ctx.addIssue({ code: 'custom', message: `Encuentro ${n}: la hora de fin tiene que ser posterior a la de inicio.` })
        return z.NEVER
      }
      out.push({ startsAt: arDateTime(s.date, s.start), endsAt: s.end ? arDateTime(s.date, s.end) : null })
    }
    return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  })

/**
 * Taller o práctica. Según `scheduleType` se exigen los campos de recurrencia
 * (día + hora) o al menos un encuentro con fecha; los del otro modo se descartan.
 */
export const workshopSchema = z
  .object({
    kind: z.enum(['TALLER', 'PRACTICA'], { message: 'Elegí si es taller o práctica.' }),
    title: z.string().trim().min(3, 'Ingresá un título.').max(160),
    description: z.string().trim().min(10, 'Contá de qué se trata (al menos 10 caracteres).').max(5000),
    modality,
    scheduleType: z.enum(['RECURRING', 'SESSIONS']),
    recurringWeekday: z.string().optional(),
    recurringStartTime: z.string().optional(),
    recurringEndTime: optionalTime,
    recurringSince: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : null))
      .refine((v) => v === null || isDate(v), 'Fecha inválida.'),
    sessions: sessionsField,
    city: optionalText(120),
    address: optionalText(200),
    province: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .pipe(province.nullable()),
    latitude: coordinate(-90, 90),
    longitude: coordinate(-180, 180),
    price: optionalText(80),
    signupUrl: optionalUrl,
    isPublished: z
      .string()
      .optional()
      .transform((v) => v === 'on' || v === 'true'),
  })
  .transform((d, ctx) => {
    // Las virtuales no tienen lugar; lat y lng van juntas o ninguna.
    const isVirtual = d.modality === 'VIRTUAL'
    const hasCoords = !isVirtual && d.latitude != null && d.longitude != null
    const base = {
      kind: d.kind,
      title: d.title,
      description: d.description,
      modality: d.modality,
      city: isVirtual ? null : d.city,
      address: isVirtual ? null : d.address,
      province: isVirtual ? null : d.province,
      latitude: hasCoords ? d.latitude : null,
      longitude: hasCoords ? d.longitude : null,
      price: d.price,
      signupUrl: d.signupUrl,
      isPublished: d.isPublished,
    }
    if (d.scheduleType === 'RECURRING') {
      const weekday = Number(d.recurringWeekday)
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
        ctx.addIssue({ code: 'custom', path: ['recurringWeekday'], message: 'Elegí el día de la semana.' })
        return z.NEVER
      }
      const start = time('Hora de inicio').safeParse(d.recurringStartTime ?? '')
      if (!start.success) {
        ctx.addIssue({ code: 'custom', path: ['recurringStartTime'], message: 'Elegí la hora de inicio.' })
        return z.NEVER
      }
      if (d.recurringEndTime && d.recurringEndTime <= start.data) {
        ctx.addIssue({ code: 'custom', path: ['recurringEndTime'], message: 'Tiene que ser posterior a la de inicio.' })
        return z.NEVER
      }
      return {
        data: {
          ...base,
          scheduleType: 'RECURRING' as const,
          recurringWeekday: weekday,
          recurringStartTime: start.data,
          recurringEndTime: d.recurringEndTime,
          recurringSince: d.recurringSince ? stringToDbDate(d.recurringSince) : null,
        },
        sessions: [] as { startsAt: Date; endsAt: Date | null }[],
      }
    }
    if (d.sessions.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['sessions'], message: 'Cargá al menos un encuentro con fecha.' })
      return z.NEVER
    }
    return {
      data: {
        ...base,
        scheduleType: 'SESSIONS' as const,
        recurringWeekday: null,
        recurringStartTime: null,
        recurringEndTime: null,
        recurringSince: null,
      },
      sessions: d.sessions,
    }
  })

export type WorkshopInput = z.output<typeof workshopSchema>

/** Errores de zod como { campo: 'mensaje' } para mostrar debajo de cada input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_')
    if (!out[key]) out[key] = issue.message
  }
  return out
}

/** FormData → objeto plano de strings (los File se ignoran). */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of formData.entries()) if (typeof v === 'string') out[k] = v
  return out
}

export type FormState = {
  ok: boolean
  message?: string
  errors?: Record<string, string>
}
