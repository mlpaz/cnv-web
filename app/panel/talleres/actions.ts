'use server'

import { revalidatePath } from 'next/cache'
import { requireFacilitatorNoRedirect } from '@/lib/auth-helpers'
import { fieldErrors, formToObject, workshopSchema, type FormState } from '@/lib/validation'
import { getProfileByUserId } from '@/db/facilitators/repository'
import { createWorkshop, deleteWorkshop, updateWorkshop } from '@/db/workshops/repository'
import { checkCity } from '@/lib/places'

/** Perfil del usuario logueado; todas las operaciones quedan acotadas a él. */
async function currentProfile() {
  const user = await requireFacilitatorNoRedirect()
  const profile = await getProfileByUserId(user.id)
  if (!profile) throw new Error('unauthorized')
  return profile
}

function revalidate(slug: string) {
  revalidatePath('/panel/talleres')
  revalidatePath(`/facilitadores/${slug}`)
  revalidatePath('/')
}

/** Crea (sin `id`) o edita (con `id`) un taller. */
export async function saveWorkshopAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let profile
  try {
    profile = await currentProfile()
  } catch {
    return { ok: false, message: 'Tu sesión expiró. Volvé a ingresar.' }
  }
  const raw = formToObject(formData)
  const parsed = workshopSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: 'Revisá los campos marcados.' }

  // La ciudad tiene que ser una localidad de la provincia (lista de Georef).
  const cityCheck = await checkCity(parsed.data.data.province, parsed.data.data.city)
  if (!cityCheck.ok) return { ok: false, errors: { [cityCheck.field]: cityCheck.message }, message: 'Revisá los campos marcados.' }
  parsed.data.data.city = cityCheck.city

  const id = raw.id?.trim()
  if (id) {
    const count = await updateWorkshop(profile.id, id, parsed.data)
    if (count === 0) return { ok: false, message: 'No encontramos esa actividad.' }
  } else {
    await createWorkshop(profile.id, parsed.data)
  }
  revalidate(profile.slug)
  return { ok: true, message: id ? 'Cambios guardados.' : 'Publicado.' }
}

export async function deleteWorkshopAction(id: string): Promise<FormState> {
  let profile
  try {
    profile = await currentProfile()
  } catch {
    return { ok: false, message: 'Tu sesión expiró. Volvé a ingresar.' }
  }
  const count = await deleteWorkshop(profile.id, id)
  if (count === 0) return { ok: false, message: 'No encontramos esa actividad.' }
  revalidate(profile.slug)
  return { ok: true }
}
