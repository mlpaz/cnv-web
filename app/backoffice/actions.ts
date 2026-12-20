'use server'

import { getUser } from '@/lib/auth-helpers'
import { hashPassword, verifyPassword } from '@/lib/password'
import { isRateLimited, RATE_LIMITED_MESSAGE } from '@/lib/rateLimit'
import { changePasswordSchema, fieldErrors, formToObject, type FormState } from '@/lib/validation'
import { updateUser } from '@/db/users/repository'

/**
 * Cambia (o crea, si la cuenta es solo de Google) la contraseña del usuario
 * logueado. Con contraseña previa, exige la actual. Limitado por usuario.
 */
export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getUser()
  if (!user) return { ok: false, message: 'Tu sesión expiró. Volvé a ingresar.' }
  if (isRateLimited('password', user.id)) return { ok: false, message: RATE_LIMITED_MESSAGE }

  const parsed = changePasswordSchema.safeParse(formToObject(formData))
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  const { current, password } = parsed.data

  if (user.passwordHash) {
    if (!current || !(await verifyPassword(current, user.passwordHash))) {
      return { ok: false, errors: { current: 'La contraseña actual no es correcta.' } }
    }
    if (await verifyPassword(password, user.passwordHash)) {
      return { ok: false, errors: { password: 'La nueva contraseña tiene que ser distinta de la actual.' } }
    }
  }

  await updateUser(user.id, { passwordHash: await hashPassword(password) })
  return {
    ok: true,
    message: user.passwordHash ? 'Listo, tu contraseña se cambió.' : 'Listo, ya podés entrar también con tu email y esta contraseña.',
  }
}
