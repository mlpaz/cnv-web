// Rutas compartidas (sin imports de servidor: las usa también proxy.ts).

/** Login del backoffice. No se enlaza desde la navegación pública. */
export const LOGIN_PATH = '/backoffice/login'

export function loginUrl(redirectTo?: string) {
  return redirectTo ? `${LOGIN_PATH}?redirect=${encodeURIComponent(redirectTo)}` : LOGIN_PATH
}
