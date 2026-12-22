'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, MapPinned } from 'lucide-react'
import { Autocomplete, Button, Input, cx } from '@/components/ui'
import LocationPickerLazy from '@/components/LocationPickerLazy'
import type { MapFocus, PickSource } from '@/components/LocationPicker'
import { PROVINCES } from '@/lib/constants'
import type { LatLng } from '@/lib/geo'
import { cityLatLng, findCity, inProvince, loadPlaces, type PlacesData } from '@/lib/places'

type GeoResult = {
  lat: number
  lng: number
  address: string | null
  city: string | null
  province: string | null
  /** Nombres candidatos de la localidad (ver lib/geocode.ts). */
  localities: string[]
}
type Status = { kind: 'info' | 'error' | 'ok'; text: string } | null

/** Paso numerado con tilde cuando está completo. */
function StepLabel({ n, htmlFor, done, children }: { n: number; htmlFor: string; done: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="field-label flex items-center gap-1.5">
      {done ? (
        <CheckCircle2 size={15} aria-hidden className="text-positive" />
      ) : (
        <span className="inline-flex h-[15px] w-[15px] items-center justify-center rounded-full bg-primary text-[0.6rem] text-on-primary">
          {n}
        </span>
      )}
      {children}
    </label>
  )
}

/**
 * Lugar paso a paso, sincronizado con el mapa:
 *  1. Provincia (autocompletar) → zoom a la provincia.
 *  2. Ciudad: localidades de esa provincia (Georef) → zoom a la ciudad.
 *  3. Dirección (si `withAddress`) → se ubica en el mapa y marca el punto.
 * Cada paso se habilita cuando el anterior es válido; cambiar uno borra los
 * siguientes. Tocar el mapa o "Usar mi ubicación" completa los tres campos
 * (provincia, ciudad/barrio y dirección) a partir de ese punto. Envía: province, city, address,
 * latitude, longitude (con el form del que forma parte).
 */
export default function PlaceFields({
  idPrefix,
  initial,
  errors,
  emptyHint,
  withAddress = true,
}: {
  idPrefix: string
  initial: { address: string | null; city: string | null; province: string | null; latitude: number | null; longitude: number | null }
  errors: Record<string, string>
  emptyHint?: string
  /** false: solo provincia y ciudad (el perfil no guarda la calle). */
  withAddress?: boolean
}) {
  const [places, setPlaces] = useState<PlacesData | null>(null)
  const [province, setProvince] = useState(initial.province ?? '')
  const [city, setCity] = useState(initial.city ?? '')
  const [address, setAddress] = useState(initial.address ?? '')
  const [pos, setPos] = useState<LatLng | null>(
    initial.latitude != null && initial.longitude != null ? { lat: initial.latitude, lng: initial.longitude } : null
  )
  // La dirección cuenta como "bien cargada" cuando quedó ubicada en el mapa.
  const [addressPlaced, setAddressPlaced] = useState(!!(initial.address && pos))
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const requestId = useRef(0)
  const focusKey = useRef(0)

  useEffect(() => {
    loadPlaces().then((data) => {
      setPlaces(data)
      // Sin punto todavía (p. ej. al editar): arrancar enfocado en la ciudad o la provincia.
      if (pos || !initial.province || !data[initial.province]) return
      const entry = initial.city ? findCity(data, initial.province, initial.city) : null
      setFocus(
        entry
          ? { key: ++focusKey.current, center: cityLatLng(entry), zoom: 13 }
          : { key: ++focusKey.current, bounds: data[initial.province].b }
      )
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar
  }, [])

  const provinceOk = !!province && (PROVINCES as readonly string[]).includes(province)
  const cityEntry = places && provinceOk && city ? findCity(places, province, city) : null
  const cityOk = !!cityEntry
  const cityOptions = useMemo(() => (places && provinceOk ? places[province].c.map((c) => c[0]) : []), [places, province, provinceOk])

  const zoomTo = (f: Omit<MapFocus, 'key'>) => setFocus({ ...f, key: ++focusKey.current })

  // ---- 1. Provincia
  const onProvince = (p: string) => {
    setProvince(p)
    setCity('')
    setAddress('')
    setAddressPlaced(false)
    setPos(null)
    setStatus(null)
    if (p && places?.[p]) zoomTo({ bounds: places[p].b })
  }

  // ---- 2. Ciudad
  const onCity = (c: string) => {
    setCity(c)
    setAddress('')
    setAddressPlaced(false)
    setStatus(null)
    const entry = c && places ? findCity(places, province, c) : null
    if (!entry) return setPos(null)
    const center = cityLatLng(entry)
    zoomTo({ center, zoom: withAddress ? 14 : 13 })
    // Perfil: con la ciudad alcanza, el punto va al centro (se puede ajustar tocando el mapa).
    if (!withAddress) {
      setPos(center)
      setStatus({ kind: 'ok', text: `Te ubicamos en ${entry[0]}. Si querés, tocá el mapa para marcar tu barrio.` })
    } else {
      setPos(null)
    }
  }

  // ---- Geocodificación (servidor: /api/geocode)
  const call = async (params: Record<string, string>): Promise<GeoResult | null | 'error'> => {
    const id = ++requestId.current
    setBusy(true)
    try {
      const res = await fetch(`/api/geocode?${new URLSearchParams(params)}`)
      const data = await res.json().catch(() => null)
      if (id !== requestId.current) return null
      if (!res.ok) {
        setStatus({ kind: 'error', text: data?.message ?? 'No pudimos consultar el mapa.' })
        return 'error'
      }
      return (data?.result as GeoResult | null) ?? null
    } catch {
      if (id === requestId.current) setStatus({ kind: 'error', text: 'No pudimos consultar el mapa. Revisá tu conexión.' })
      return 'error'
    } finally {
      if (id === requestId.current) setBusy(false)
    }
  }

  // ---- 3. Dirección → mapa
  const locateAddress = async () => {
    if (!cityOk || !places) return
    const street = address.trim()
    if (street.length < 3) return setStatus({ kind: 'error', text: 'Escribí la calle y el número.' })
    setStatus({ kind: 'info', text: 'Buscando la dirección…' })
    const result = await call({ q: `${street}, ${cityEntry![0]}, ${province}, Argentina` })
    if (result === 'error') return
    // Tiene que caer en la provincia elegida (Nominatim a veces encuentra homónimos en otro lado).
    if (!result || !inProvince(places, province, result)) {
      setAddressPlaced(false)
      return setStatus({
        kind: 'error',
        text: `No encontramos esa dirección en ${cityEntry![0]}. Revisala o marcá el lugar tocando el mapa.`,
      })
    }
    setPos({ lat: result.lat, lng: result.lng })
    setAddressPlaced(true)
    setStatus({ kind: 'ok', text: 'Dirección ubicada en el mapa. Si no es exacta, tocá el mapa para ajustarla.' })
  }

  // ---- Mapa → datos
  const onPick = async (next: LatLng | null, source: PickSource) => {
    if (source === 'clear' || !next) {
      setPos(null)
      setAddressPlaced(false)
      return setStatus(null)
    }
    // Tocar el mapa o "Usar mi ubicación" completa provincia, ciudad y dirección.
    setPos(next)
    setStatus({ kind: 'info', text: withAddress ? 'Buscando la dirección de ese punto…' : 'Buscando la ciudad de ese punto…' })
    const result = await call({ lat: String(next.lat), lng: String(next.lng) })
    if (result === 'error' || !places) return
    if (!result || !result.province) {
      setAddressPlaced(false)
      return setStatus({ kind: 'error', text: 'Ese punto no está en Argentina o no tiene dirección. Probá en otro lugar.' })
    }

    // Provincia + la primera localidad candidata que esté en la lista oficial.
    const p = result.province
    const entry = result.localities.map((name) => findCity(places, p, name)).find(Boolean) ?? null
    setProvince(p)
    setCity(entry ? entry[0] : '')
    if (!entry) {
      setAddress(withAddress ? (result.address ?? '') : '')
      setAddressPlaced(false)
      return setStatus({ kind: 'error', text: `Marcamos el punto en ${p}. Elegí la ciudad de las sugerencias.` })
    }

    if (!withAddress) {
      return setStatus({ kind: 'ok', text: `Ubicación marcada en ${entry[0]}, ${p}.` })
    }
    if (result.address) {
      setAddress(result.address)
      setAddressPlaced(true)
      setStatus({ kind: 'ok', text: 'Completamos la dirección desde el mapa. Revisala y editala si hace falta.' })
    } else {
      setAddress('')
      setAddressPlaced(false)
      setStatus({ kind: 'info', text: `Marcamos el punto en ${entry[0]}, pero no hay una dirección cerca. Escribila a mano.` })
    }
  }

  const statusClass =
    status?.kind === 'error' ? 'field-error mt-0' : status?.kind === 'ok' ? 'text-sm font-semibold text-positive' : 'text-sm text-tertiary'

  return (
    <div className="space-y-4">
      <div className={cx('grid gap-4', withAddress ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        <div className="min-w-0">
          <StepLabel n={1} htmlFor={`${idPrefix}-province`} done={provinceOk}>
            Provincia
          </StepLabel>
          <Autocomplete
            id={`${idPrefix}-province`}
            name="province"
            options={PROVINCES}
            value={provinceOk ? province : ''}
            onChange={onProvince}
            placeholder="Empezá a escribir…"
            invalidText="Esa provincia no existe. Elegí una de las sugerencias."
            invalid={!!errors.province}
          />
          {errors.province && <p className="field-error">{errors.province}</p>}
        </div>

        <div className="min-w-0">
          <StepLabel n={2} htmlFor={`${idPrefix}-city`} done={cityOk}>
            {province === 'Ciudad Autónoma de Buenos Aires' ? 'Barrio' : 'Ciudad / localidad'}
          </StepLabel>
          <Autocomplete
            id={`${idPrefix}-city`}
            name="city"
            options={cityOptions}
            value={cityOk ? cityEntry![0] : ''}
            onChange={onCity}
            disabled={!provinceOk || !places}
            placeholder={!provinceOk ? 'Primero elegí la provincia' : !places ? 'Cargando localidades…' : 'Empezá a escribir…'}
            invalidText={`No encontramos esa localidad en ${province}. Elegí una de las sugerencias.`}
            invalid={!!errors.city}
          />
          {errors.city && <p className="field-error">{errors.city}</p>}
        </div>

        {withAddress && (
          <div className="min-w-0">
            <StepLabel n={3} htmlFor={`${idPrefix}-address`} done={cityOk && addressPlaced}>
              Dirección
            </StepLabel>
            <Input
              id={`${idPrefix}-address`}
              // Deshabilitado no se envía: por eso el input oculto con el mismo name.
              value={address}
              onChange={(e) => {
                setAddress(e.target.value)
                setAddressPlaced(false)
              }}
              onBlur={() => {
                if (cityOk && !addressPlaced && address.trim().length >= 4) void locateAddress()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void locateAddress()
                }
              }}
              disabled={!cityOk}
              placeholder={cityOk ? 'Ej.: Av. Corrientes 1234' : 'Primero elegí la ciudad'}
              autoComplete="street-address"
              aria-invalid={!!errors.address}
              className={cx(!cityOk && 'cursor-not-allowed bg-surface-container')}
            />
            <input type="hidden" name="address" value={cityOk ? address : ''} />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
        )}
      </div>

      {(withAddress || status) && (
        <div className="flex flex-wrap items-center gap-3">
          {withAddress && (
            <Button size="sm" variant="secondary" onClick={locateAddress} disabled={busy || !cityOk || !address.trim()}>
              <MapPinned size={16} aria-hidden /> {busy ? 'Buscando…' : 'Ubicar en el mapa'}
            </Button>
          )}
          {status && (
            <p role="status" className={statusClass}>
              {status.text}
            </p>
          )}
        </div>
      )}

      <div>
        <span className="field-label">Ubicación en el mapa</span>
        <LocationPickerLazy value={pos} onChange={onPick} emptyHint={emptyHint} focus={focus} />
        {(errors.latitude || errors.longitude) && <p className="field-error">{errors.latitude ?? errors.longitude}</p>}
      </div>
    </div>
  )
}
