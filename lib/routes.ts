// Rutas compartidas (sin imports de servidor: las usa también proxy.ts).

/** Login del backoffice (botón «Soy facilitador/a» del header). */
export const LOGIN_PATH = '/backoffice/login'

export function loginUrl(redirectTo?: string) {
  return redirectTo ? `${LOGIN_PATH}?redirect=${encodeURIComponent(redirectTo)}` : LOGIN_PATH
}
