/**
 * Normaliza un link que carga el usuario: agrega https:// si falta y solo
 * acepta http(s). Devuelve null si está vacío; tira Error si es inválido.
 */
export function normalizeUrl(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim()
  if (!value) return null
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
  let url: URL
  try {
    url = new URL(withProtocol)
  } catch {
    throw new Error('INVALID_URL')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('INVALID_URL')
  if (!url.hostname.includes('.')) throw new Error('INVALID_URL')
  return url.toString()
}

/** Solo rutas internas ("/panel"), nunca "//evil.com" ni URLs absolutas. */
export function safeRedirectPath(target: string | null | undefined, fallback = '/'): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) return fallback
  return target
}
