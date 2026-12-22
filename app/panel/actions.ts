'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireFacilitatorNoRedirect, requireAdminNoRedirect } from '@/lib/auth-helpers'
import { fieldErrors, formToObject, profileSchema, type FormState } from '@/lib/validation'
import { createEmptyProfile, getProfileByUserId, updateProfile } from '@/db/facilitators/repository'
import { checkCity } from '@/lib/places'

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let user
  try {
    user = await requireFacilitatorNoRedirect()
  } catch {
    return { ok: false, message: 'Tu sesión expiró. Volvé a ingresar.' }
  }
  const profile = await getProfileByUserId(user.id)
  if (!profile) return { ok: false, message: 'No encontramos tu perfil.' }

  const parsed = profileSchema.safeParse(formToObject(formData))
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: 'Revisá los campos marcados.' }

  // La ciudad tiene que ser una localidad de la provincia (lista de Georef).
  const cityCheck = await checkCity(parsed.data.province, parsed.data.city)
  if (!cityCheck.ok) return { ok: false, errors: { [cityCheck.field]: cityCheck.message }, message: 'Revisá los campos marcados.' }
  parsed.data.city = cityCheck.city

  const { latitude, longitude, ...rest } = parsed.data
  // Lat y lng van juntas: si falta una, no se guarda ninguna.
  const hasCoords = latitude != null && longitude != null
  await updateProfile(user.id, {
    ...rest,
    latitude: hasCoords ? latitude : null,
    longitude: hasCoords ? longitude : null,
  })
  revalidatePath('/panel')
  revalidatePath(`/facilitadores/${profile.slug}`)
  revalidatePath('/')
  return { ok: true, message: rest.isPublished ? 'Perfil guardado y publicado.' : 'Perfil guardado (oculto en el buscador).' }
}

/** Un admin sin perfil puede crearse uno para aparecer también como facilitador. */
export async function createOwnProfileAction() {
  const admin = await requireAdminNoRedirect()
  if (!(await getProfileByUserId(admin.id))) {
    await createEmptyProfile(admin.id, admin.name || admin.email.split('@')[0])
  }
  redirect('/panel')
}
