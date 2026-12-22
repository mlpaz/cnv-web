'use client'

import { useActionState, useEffect, useState } from 'react'
import { CalendarRange, Repeat } from 'lucide-react'
import { Alert, Button, Field, Input, Select, Textarea, cx } from '@/components/ui'
import { ACTIVITY_KIND_LABELS, MODALITY_LABELS } from '@/lib/constants'
import PlaceFields from '@/components/PlaceFields'
import { addDays, dbDateToString, MAX_SESSIONS, toArDate, toArTime, WEEKDAY_OPTIONS } from '@/lib/schedule'
import type { FormState } from '@/lib/validation'
import type { WorkshopWithSessions } from '@/db/workshops/repository'
import { saveWorkshopAction } from './actions'

export type WorkshopFormData = WorkshopWithSessions

type Kind = 'TALLER' | 'PRACTICA'
type ScheduleType = 'RECURRING' | 'SESSIONS'
type SessionRow = { date: string; start: string; end: string }

const MODALITY_OPTIONS = Object.entries(MODALITY_LABELS).map(([value, label]) => ({ value, label }))
const EMPTY_ROW: SessionRow = { date: '', start: '', end: '' }

/** Los talleres suelen tener encuentros con fecha; las prácticas, repetirse cada semana. */
const DEFAULT_SCHEDULE: Record<Kind, ScheduleType> = { TALLER: 'SESSIONS', PRACTICA: 'RECURRING' }

function initialRows(w?: WorkshopFormData): SessionRow[] {
  if (!w || w.sessions.length === 0) return [{ ...EMPTY_ROW }]
  return w.sessions.map((s) => ({
    date: toArDate(s.startsAt),
    start: toArTime(s.startsAt),
    end: s.endsAt ? toArTime(s.endsAt) : '',
  }))
}

/** Botones tipo "pill" para elegir entre dos opciones. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; icon?: React.ReactNode }[]
  onChange: (v: T) => void
}) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-full border border-outline-variant bg-surface p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cx(
              'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold transition-colors',
              value === o.value ? 'bg-primary text-on-primary shadow-[var(--shadow-soft)]' : 'text-on-surface-variant hover:text-primary'
            )}
          >
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function WorkshopForm({ workshop, onDone }: { workshop?: WorkshopFormData; onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveWorkshopAction, { ok: false })
  const e = state.errors ?? {}
  const p = workshop?.id ?? 'new'

  const [kind, setKind] = useState<Kind>(workshop?.kind ?? 'TALLER')
  const [scheduleType, setScheduleType] = useState<ScheduleType>(workshop?.scheduleType ?? 'SESSIONS')
  // Si la persona eligió el modo a mano, cambiar el tipo ya no se lo pisa.
  const [scheduleTouched, setScheduleTouched] = useState(!!workshop)
  const [rows, setRows] = useState<SessionRow[]>(() => initialRows(workshop))
  // Controlada: las virtuales no muestran el bloque "Dónde".
  const [modality, setModality] = useState<string>(workshop?.modality ?? 'PRESENCIAL')

  useEffect(() => {
    if (state.ok) onDone()
  }, [state, onDone])

  const changeKind = (k: Kind) => {
    setKind(k)
    if (!scheduleTouched) setScheduleType(DEFAULT_SCHEDULE[k])
  }

  const changeSchedule = (t: ScheduleType) => {
    setScheduleType(t)
    setScheduleTouched(true)
  }

  /** Cambia la cantidad de encuentros conservando los ya cargados (los nuevos copian el horario del último). */
  const setCount = (n: number) => {
    const count = Math.min(MAX_SESSIONS, Math.max(1, Math.floor(n) || 1))
    setRows((prev) => {
      if (count <= prev.length) return prev.slice(0, count)
      const last = prev[prev.length - 1] ?? EMPTY_ROW
      return [...prev, ...Array.from({ length: count - prev.length }, () => ({ date: '', start: last.start, end: last.end }))]
    })
  }

  const updateRow = (i: number, patch: Partial<SessionRow>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  /** Completa los encuentros siguientes cada 7 días a partir del primero, con su mismo horario. */
  const fillWeekly = () =>
    setRows((prev) => {
      const first = prev[0]
      if (!first?.date) return prev
      return prev.map((_, i) => (i === 0 ? first : { date: addDays(first.date, 7 * i), start: first.start, end: first.end }))
    })

  const isPractica = kind === 'PRACTICA'

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {workshop && <input type="hidden" name="id" value={workshop.id} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="scheduleType" value={scheduleType} />
      <input type="hidden" name="sessions" value={scheduleType === 'SESSIONS' ? JSON.stringify(rows) : '[]'} />

      <Segmented<Kind>
        label="¿Qué vas a publicar?"
        value={kind}
        onChange={changeKind}
        options={[
          { value: 'TALLER', label: 'Taller' },
          { value: 'PRACTICA', label: 'Práctica' },
        ]}
      />
      <p className="-mt-3 text-sm text-on-surface-variant">
        {isPractica
          ? 'Las prácticas (o círculos de práctica) suelen ser encuentros recurrentes para sostener la práctica.'
          : 'Los talleres suelen tener una cantidad definida de encuentros.'}
      </p>

      <Field label="Título *" htmlFor={`title-${p}`} error={e.title}>
        <Input
          id={`title-${p}`}
          name="title"
          defaultValue={workshop?.title}
          placeholder={isPractica ? 'Ej.: Círculo de práctica de los martes' : 'Ej.: Introducción a la CNV'}
          required
          aria-invalid={!!e.title}
        />
      </Field>
      <Field label="Descripción *" htmlFor={`description-${p}`} error={e.description}>
        <Textarea id={`description-${p}`} name="description" rows={5} defaultValue={workshop?.description} required aria-invalid={!!e.description} />
      </Field>
      <Field label="Modalidad *" htmlFor={`modality-${p}`} error={e.modality} className="sm:max-w-xs">
        <Select
          id={`modality-${p}`}
          name="modality"
          value={modality}
          onChange={(ev) => setModality(ev.target.value)}
          options={MODALITY_OPTIONS}
        />
      </Field>

      {/* Cuándo */}
      <fieldset className="space-y-4 rounded-2xl bg-surface-container p-4">
        <legend className="sr-only">Fechas y horarios</legend>
        <Segmented<ScheduleType>
          label="Fechas y horarios"
          value={scheduleType}
          onChange={changeSchedule}
          options={[
            { value: 'RECURRING', label: 'Se repite cada semana', icon: <Repeat size={16} aria-hidden /> },
            { value: 'SESSIONS', label: 'Encuentros con fecha', icon: <CalendarRange size={16} aria-hidden /> },
          ]}
        />

        {scheduleType === 'RECURRING' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Día *" htmlFor={`weekday-${p}`} error={e.recurringWeekday}>
              <Select
                id={`weekday-${p}`}
                name="recurringWeekday"
                defaultValue={workshop?.recurringWeekday != null ? String(workshop.recurringWeekday) : ''}
                placeholder="Elegí un día"
                options={WEEKDAY_OPTIONS}
              />
            </Field>
            <Field label="Desde *" htmlFor={`rstart-${p}`} error={e.recurringStartTime}>
              <Input id={`rstart-${p}`} name="recurringStartTime" type="time" defaultValue={workshop?.recurringStartTime ?? ''} />
            </Field>
            <Field label="Hasta" htmlFor={`rend-${p}`} error={e.recurringEndTime}>
              <Input id={`rend-${p}`} name="recurringEndTime" type="time" defaultValue={workshop?.recurringEndTime ?? ''} />
            </Field>
            <Field label="Empieza el" htmlFor={`rsince-${p}`} error={e.recurringSince} hint="Opcional.">
              <Input
                id={`rsince-${p}`}
                name="recurringSince"
                type="date"
                defaultValue={workshop?.recurringSince ? dbDateToString(workshop.recurringSince) : ''}
              />
            </Field>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Cantidad de encuentros *" htmlFor={`count-${p}`} className="w-48">
                <Input
                  id={`count-${p}`}
                  type="number"
                  min={1}
                  max={MAX_SESSIONS}
                  value={rows.length}
                  onChange={(ev) => setCount(Number(ev.target.value))}
                />
              </Field>
              {rows.length > 1 && (
                <Button size="sm" variant="secondary" onClick={fillWeekly} disabled={!rows[0]?.date}>
                  <Repeat size={16} aria-hidden /> Repetir semanalmente desde el 1.º
                </Button>
              )}
            </div>
            <ol className="space-y-2">
              {rows.map((r, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
                  <span className="w-7 text-center font-label text-sm font-semibold text-tertiary" aria-hidden>
                    {i + 1}
                  </span>
                  <Input
                    type="date"
                    aria-label={`Encuentro ${i + 1}: fecha`}
                    value={r.date}
                    onChange={(ev) => updateRow(i, { date: ev.target.value })}
                  />
                  <Input
                    type="time"
                    aria-label={`Encuentro ${i + 1}: hora de inicio`}
                    value={r.start}
                    onChange={(ev) => updateRow(i, { start: ev.target.value })}
                  />
                  <Input
                    type="time"
                    aria-label={`Encuentro ${i + 1}: hora de fin (opcional)`}
                    value={r.end}
                    onChange={(ev) => updateRow(i, { end: ev.target.value })}
                  />
                </li>
              ))}
            </ol>
            <p className="field-hint">Fecha, hora de inicio y hora de fin (opcional) de cada encuentro. Hora de Argentina.</p>
            {e.sessions && <p className="field-error">{e.sessions}</p>}
          </div>
        )}
      </fieldset>

      {/* Dónde: solo presenciales e híbridas (como la ubicación del perfil). */}
      {modality !== 'VIRTUAL' ? (
        <fieldset className="space-y-4 rounded-2xl bg-surface-container p-4">
          <legend className="field-label float-left mb-2 w-full">Dónde</legend>
          <div className="clear-both">
            <PlaceFields
              idPrefix={`place-${p}`}
              initial={{
                address: workshop?.address ?? null,
                city: workshop?.city ?? null,
                province: workshop?.province ?? null,
                latitude: workshop?.latitude ?? null,
                longitude: workshop?.longitude ?? null,
              }}
              errors={e}
              emptyHint="Completá provincia, ciudad y dirección, o tocá «Usar mi ubicación»."
            />
          </div>
        </fieldset>
      ) : (
        <p className="text-sm text-on-surface-variant">Es virtual: no hace falta cargar lugar ni ubicación.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor" htmlFor={`price-${p}`} error={e.price} hint="Ej.: $15.000 / Gratuito / A la gorra">
          <Input id={`price-${p}`} name="price" defaultValue={workshop?.price ?? ''} />
        </Field>
        <Field label="Link de inscripción" htmlFor={`signupUrl-${p}`} error={e.signupUrl}>
          <Input id={`signupUrl-${p}`} name="signupUrl" type="url" placeholder="https://…" defaultValue={workshop?.signupUrl ?? ''} />
        </Field>
      </div>
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" name="isPublished" defaultChecked={workshop?.isPublished ?? true} className="h-5 w-5 accent-[var(--color-primary)]" />
        Visible en mi perfil
      </label>
      {state.message && !state.ok && <Alert variant="error">{state.message}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : workshop ? 'Guardar cambios' : `Publicar ${ACTIVITY_KIND_LABELS[kind].toLowerCase()}`}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
