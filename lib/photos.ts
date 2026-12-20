/** Máximo que acepta el servidor (lo que efectivamente se sube). */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024

/**
 * Máximo de la foto original que se elige en el navegador: se recorta y
 * comprime ahí (512×512 JPG) antes de subir, así que puede ser más pesada.
 */
export const MAX_SOURCE_PHOTO_BYTES = 15 * 1024 * 1024

/** Lado del recorte cuadrado que se sube. */
export const PHOTO_OUTPUT_SIZE = 512

/**
 * Detecta el tipo real por los primeros bytes (no confiamos en el
 * Content-Type ni en la extensión que manda el navegador).
 */
export function detectImageMime(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  )
    return 'image/png'
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  )
    return 'image/webp'
  return null
}

export function photoUrl(photoId: string | null | undefined): string | null {
  return photoId ? `/api/photos/${photoId}` : null
}
