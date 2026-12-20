// Tiempos de sesión, compartidos por NextAuth (lib/auth.ts) y el navegador.

/** Duración de la sesión (NextAuth la extiende con la actividad). */
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Cada cuánto se vuelve a leer el usuario de la base dentro del token
 * (rol). Así una aprobación de facilitador se refleja sin re-loguearse.
 */
export const SESSION_RECHECK_MS = 5 * 60 * 1000
