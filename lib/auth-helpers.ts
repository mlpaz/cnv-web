import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { getUserById } from '@/db/users/repository'
import { isAdminUser, isFacilitatorUser } from '@/lib/roles'
import { loginUrl } from '@/lib/routes'

/** Sesión activa de NextAuth (o null). */
export async function getSession() {
  return getServerSession(authOptions)
}

/**
 * Usuario autenticado (fila completa de `users`) o null. Lee la base siempre:
 * los permisos se deciden con el rol actual, no con el del token.
 */
export async function getUser() {
  const session = await getSession()
  if (!session?.user?.id) return null
  return getUserById(session.user.id)
}

/** Requiere sesión; si no hay, manda al login y vuelve a `from` después. */
export async function requireAuth(from = '/') {
  const user = await getUser()
  if (!user) redirect(loginUrl(from))
  return user
}

export async function requireAdmin(from = '/admin/solicitudes') {
  const user = await requireAuth(from)
  if (!isAdminUser(user)) redirect('/')
  return user
}

export async function requireFacilitator(from = '/panel') {
  const user = await requireAuth(from)
  if (!isFacilitatorUser(user)) redirect('/sumate')
  return user
}

/**
 * Versiones sin redirect para Server Actions y Route Handlers: tiran
 * Error('unauthorized') para que el caller devuelva un mensaje o un 401/403.
 */
export async function requireAdminNoRedirect() {
  const user = await getUser()
  if (!user || !isAdminUser(user)) throw new Error('unauthorized')
  return user
}

export async function requireFacilitatorNoRedirect() {
  const user = await getUser()
  if (!user || !isFacilitatorUser(user)) throw new Error('unauthorized')
  return user
}
