'use client'

import { useActionState } from 'react'
import { Save } from 'lucide-react'
import { Alert, Button, Field, Input, Panel, Select, Textarea } from '@/components/ui'
import LocationPickerLazy from '@/components/LocationPickerLazy'
import { CERTIFICATION_LABELS, PROVINCES } from '@/lib/constants'
import type { FormState } from '@/lib/validation'
import { updateProfileAction } from './actions'

export type ProfileFormData = {
  displayName: string
  headline: string | null
  summary: string | null
  materialsUrl: string | null
  contactEmail: string | null
  instagram: string | null
  facebook: string | null
  youtube: string | null
  city: string | null
  province: string | null
  latitude: number | null
  longitude: number | null
  certification: keyof typeof CERTIFICATION_LABELS
  isPublished: boolean
}

const PROVINCE_OPTIONS = PROVINCES.map((p) => ({ value: p, label: p }))

export default function ProfileFormClient({ profile }: { profile: ProfileFormData }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(updateProfileAction, { ok: false })
  const e = state.errors ?? {}
  const initialPos = profile.latitude != null && profile.longitude != null ? { lat: profile.latitude, lng: profile.longitude } : null

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <Panel>
        <h2 className="mb-4 text-xl font-semibold">Datos personales</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre público *" htmlFor="displayName" error={e.displayName}>
            <Input id="displayName" name="displayName" defaultValue={profile.displayName} required aria-invalid={!!e.displayName} />
          </Field>
          <Field label="Email de contacto público" htmlFor="contactEmail" error={e.contactEmail} hint="Opcional. Se muestra en tu perfil.">
            <Input id="contactEmail" name="contactEmail" type="email" defaultValue={profile.contactEmail ?? ''} />
          </Field>
          <Field label="Ciudad" htmlFor="city" error={e.city}>
            <Input id="city" name="city" defaultValue={profile.city ?? ''} />
          </Field>
          <Field label="Provincia" htmlFor="province" error={e.province}>
            <Select id="province" name="province" defaultValue={profile.province ?? ''} placeholder="Sin especificar" options={PROVINCE_OPTIONS} />
          </Field>
        </div>
        <fieldset className="mt-5">
          <legend className="field-label">Certificación</legend>
          <div className="grid gap-2">
            {Object.entries(CERTIFICATION_LABELS).map(([value, label]) => (
              <label key={value} className="check-pill">
                <input type="radio" name="certification" value={value} defaultChecked={profile.certification === value} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Panel>

      <Panel>
        <h2 className="mb-4 text-xl font-semibold">Resumen</h2>
        <div className="space-y-4">
          <Field
            label="Frase corta"
            htmlFor="headline"
            error={e.headline}
            hint="Aparece en las tarjetas del buscador. Ej.: «Acompaño a familias y escuelas a dialogar desde la empatía»."
          >
            <Input id="headline" name="headline" maxLength={160} defaultValue={profile.headline ?? ''} />
          </Field>
          <Field label="Sobre vos" htmlFor="summary" error={e.summary} hint="Tu recorrido, cómo trabajás y qué ofrecés.">
            <Textarea id="summary" name="summary" rows={8} defaultValue={profile.summary ?? ''} />
          </Field>
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-4 text-xl font-semibold">Materiales y redes</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Carpeta de Drive con materiales"
            htmlFor="materialsUrl"
            error={e.materialsUrl}
            hint="Compartila como «Cualquier persona con el link»."
            className="sm:col-span-2"
          >
            <Input id="materialsUrl" name="materialsUrl" type="url" placeholder="https://drive.google.com/…" defaultValue={profile.materialsUrl ?? ''} />
          </Field>
          <Field label="Instagram" htmlFor="instagram" error={e.instagram}>
            <Input id="instagram" name="instagram" type="url" placeholder="https://instagram.com/…" defaultValue={profile.instagram ?? ''} />
          </Field>
          <Field label="Facebook" htmlFor="facebook" error={e.facebook}>
            <Input id="facebook" name="facebook" type="url" defaultValue={profile.facebook ?? ''} />
          </Field>
          <Field label="YouTube" htmlFor="youtube" error={e.youtube}>
            <Input id="youtube" name="youtube" type="url" defaultValue={profile.youtube ?? ''} />
          </Field>
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-1 text-xl font-semibold">Ubicación en el mapa</h2>
        <p className="mb-4 text-sm text-on-surface-variant">
          Sirve para que te encuentren con «Buscar cerca mío». Marcá tu barrio o ciudad, no hace falta la dirección exacta.
        </p>
        <LocationPickerLazy initial={initialPos} />
        {(e.latitude || e.longitude) && <p className="field-error">{e.latitude ?? e.longitude}</p>}
      </Panel>

      <div className="sticky bottom-0 z-[1000] -mx-4 flex flex-wrap items-center gap-4 border-t border-outline-variant bg-surface/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="isPublished" defaultChecked={profile.isPublished} className="h-5 w-5 accent-[var(--color-primary)]" />
          Mostrar mi perfil en el buscador
        </label>
        <Button type="submit" disabled={pending} className="ml-auto">
          <Save size={18} aria-hidden /> {pending ? 'Guardando…' : 'Guardar perfil'}
        </Button>
        {state.message && (
          <Alert variant={state.ok ? 'success' : 'error'} className="w-full">
            {state.message}
          </Alert>
        )}
      </div>
    </form>
  )
}
