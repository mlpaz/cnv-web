/**
 * Reglas de permisos en un solo lugar. Sin imports de servidor: las usan
 * también proxy.ts y los client components.
 */
type RoleLike = { role?: string | null } | null | undefined

export function isAdminUser(user: RoleLike): boolean {
  return user?.role === 'ADMIN'
}

/** Puede usar el backoffice (/panel): facilitadores aprobados y admins con perfil. */
export function isFacilitatorUser(user: RoleLike): boolean {
  return user?.role === 'FACILITATOR' || user?.role === 'ADMIN'
}
