'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { getUser } from '@/lib/auth-helpers'
import { isFacilitatorUser } from '@/lib/roles'
import { hashPassword } from '@/lib/password'
import { isRateLimited, RATE_LIMITED_MESSAGE } from '@/lib/rateLimit'
import { applicationSchema, fieldErrors, formToObject, signupSchema, type FormState } from '@/lib/validation'
import { getUserByEmail } from '@/db/users/repository'
import { createApplication, createUserWithApplication, getLatestApplicationForUser } from '@/db/applications/repository'

export type ApplyState = FormState & {
  /** Se creó una cuenta nueva: el cliente inicia sesión con el email/contraseña que cargó. */
  signInWithCredentials?: boolean
}

async function clientIp() {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}

export async function submitApplicationAction(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const raw = formToObject(formData)
  const user = await getUser()

  if (isRateLimited('apply', user?.id ?? (await clientIp()))) return { ok: false, message: RATE_LIMITED_MESSAGE }

  const app = applicationSchema.safeParse(raw)

  if (user) {
    if (!app.success) return { ok: false, errors: fieldErrors(app.error) }
    if (isFacilitatorUser(user) && user.role === 'FACILITATOR') return { ok: false, message: 'Ya sos facilitador/a de la red.' }
    const latest = await getLatestApplicationForUser(user.id)
    if (latest?.status === 'PENDING') return { ok: false, message: 'Ya tenés una solicitud en revisión.' }
    await createApplication(user.id, { ...app.data, email: user.email })
    revalidatePath('/sumate')
    revalidatePath('/admin/solicitudes')
    return { ok: true }
  }

  // Sin sesión: se crea la cuenta (email + contraseña) junto con la solicitud.
  const account = signupSchema.safeParse(raw)
  if (!app.success || !account.success) {
    return {
      ok: false,
      errors: {
        ...(account.success ? {} : fieldErrors(account.error)),
        ...(app.success ? {} : fieldErrors(app.error)),
      },
    }
  }
  if (await getUserByEmail(account.data.email)) {
    return {
      ok: false,
      errors: { email: 'Ya existe una cuenta con este email. Si te registraste con Google, elegí «Cuenta de Google».' },
    }
  }
  const passwordHash = await hashPassword(account.data.password)
  try {
    await createUserWithApplication({ email: account.data.email, passwordHash }, { ...app.data, email: account.data.email })
  } catch (e) {
    // Carrera: otra request creó la cuenta con el mismo email entre el chequeo y el insert.
    if (e instanceof Error && 'code' in e && (e as { code?: string }).code === 'P2002') {
      return { ok: false, errors: { email: 'Ya existe una cuenta con este email.' } }
    }
    throw e
  }
  revalidatePath('/admin/solicitudes')
  return { ok: true, signInWithCredentials: true }
}
