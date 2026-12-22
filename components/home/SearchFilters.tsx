'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CalendarDays, Crosshair, Search, Users, X } from 'lucide-react'
import { Button, Field, Input, Select, cx } from '@/components/ui'
import { MODALITY_LABELS, PROVINCES, RADIUS_OPTIONS } from '@/lib/constants'

const PROVINCE_OPTIONS = PROVINCES.map((p) => ({ value: p, label: p }))
const MODALITY_OPTIONS = (['PRESENCIAL', 'VIRTUAL'] as const).map((m) => ({ value: m, label: MODALITY_LABELS[m] }))
const KIND_OPTIONS = [
  { value: 'taller', label: 'Talleres' },
  { value: 'practica', label: 'Prácticas' },
]
const RADIUS_SELECT = [
  { value: '', label: 'Sin límite' },
  ...RADIUS_OPTIONS.map((r) => ({ value: String(r), label: `Hasta ${r} km` })),
]

/**
 * Filtros de la home. Todo vive en la URL (?ver=&q=&provincia=&tipo=&modalidad=&lat=&lng=&radio=);
 * `ver=actividades` busca talleres y prácticas en vez de facilitadores.
 * para que la búsqueda se pueda compartir y la resuelva el servidor.
 */
export default function SearchFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const autoLocated = useRef(false)

  const hasLocation = params.has('lat') && params.has('lng')
  const isActivities = params.get('ver') === 'actividades'

  /** Cambia entre facilitadores y actividades conservando los demás filtros. */
  const setMode = (activities: boolean) => {
    if (activities === isActivities) return
    const next = new URLSearchParams(params)
    if (activities) next.set('ver', 'actividades')
    else next.delete('ver')
    push(next)
  }


  const push = (next: URLSearchParams) => {
    next.delete('cerca')
    const qs = next.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const next = new URLSearchParams(params)
    for (const key of ['q', 'provincia', 'tipo', 'modalidad', 'radio']) {
      const v = String(form.get(key) ?? '').trim()
      if (v) next.set(key, v)
      else next.delete(key)
    }
    push(next)
  }

  const locate = () => {
    setGeoError(null)
    if (!navigator.geolocation) return setGeoError('Tu navegador no permite obtener la ubicación.')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const next = new URLSearchParams(params)
        // ~1 km de precisión alcanza y no deja la ubicación exacta en la URL.
        next.set('lat', pos.coords.latitude.toFixed(2))
        next.set('lng', pos.coords.longitude.toFixed(2))
        if (!next.has('radio')) next.set('radio', '50')
        next.delete('provincia')
        push(next)
      },
      () => {
        setLocating(false)
        setGeoError('No pudimos obtener tu ubicación. Revisá el permiso del navegador o buscá por provincia.')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
    )
  }

  const clearLocation = () => {
    const next = new URLSearchParams(params)
    next.delete('lat')
    next.delete('lng')
    next.delete('radio')
    push(next)
  }

  // Link "Cerca mío" del footer: /?cerca=1
  useEffect(() => {
    if (params.get('cerca') === '1' && !hasLocation && !autoLocated.current) {
      autoLocated.current = true
      locate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, hasLocation])

  return (
    <form
      key={params.toString()}
      onSubmit={onSubmit}
      role="search"
      className="card card--organic grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
    >
      <div
        role="radiogroup"
        aria-label="Qué querés buscar"
        className="flex w-full gap-1 rounded-full border border-outline-variant bg-surface p-1 sm:col-span-2 sm:max-w-md lg:col-span-5"
      >
        {[
          { value: false, label: 'Facilitadores', icon: <Users size={16} aria-hidden /> },
          { value: true, label: 'Actividades', icon: <CalendarDays size={16} aria-hidden /> },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={isActivities === o.value}
            onClick={() => setMode(o.value)}
            className={cx(
              'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold transition-colors',
              isActivities === o.value
                ? 'bg-primary text-on-primary shadow-[var(--shadow-soft)]'
                : 'text-on-surface-variant hover:text-primary'
            )}
          >
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
      <Field label={isActivities ? 'Actividad, facilitador o lugar' : 'Nombre, ciudad o enfoque'} htmlFor="q">
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={params.get('q') ?? ''}
          placeholder={isActivities ? 'Ej. círculo, crianza, Rosario…' : 'Ej. Lucía, Rosario, crianza…'}
        />
      </Field>
      {hasLocation ? (
        <Field label="Distancia" htmlFor="radio">
          <Select id="radio" name="radio" defaultValue={params.get('radio') ?? ''} options={RADIUS_SELECT} />
        </Field>
      ) : (
        <Field label="Provincia" htmlFor="provincia">
          <Select
            id="provincia"
            name="provincia"
            defaultValue={params.get('provincia') ?? ''}
            placeholder="Todas"
            options={PROVINCE_OPTIONS}
          />
        </Field>
      )}
      <Field label={isActivities ? 'Tipo' : 'Actividad'} htmlFor="tipo">
        <Select id="tipo" name="tipo" defaultValue={params.get('tipo') ?? ''} placeholder="Todas" options={KIND_OPTIONS} />
      </Field>
      <Field label="Modalidad" htmlFor="modalidad">
        <Select
          id="modalidad"
          name="modalidad"
          defaultValue={params.get('modalidad') ?? ''}
          placeholder="Todas"
          options={MODALITY_OPTIONS}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        <Search size={18} aria-hidden /> {pending ? 'Buscando…' : 'Buscar'}
      </Button>

      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-5">
        {hasLocation ? (
          <>
            <span className="chip chip--tertiary">
              <Crosshair size={12} aria-hidden /> Ordenado por cercanía a tu ubicación
            </span>
            <Button size="sm" variant="ghost" onClick={clearLocation}>
              <X size={16} aria-hidden /> Quitar ubicación
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={locate} disabled={locating}>
            <Crosshair size={16} aria-hidden /> {locating ? 'Buscando tu ubicación…' : 'Buscar cerca mío'}
          </Button>
        )}
        {geoError && <span className="field-error mt-0">{geoError}</span>}
      </div>
    </form>
  )
}
