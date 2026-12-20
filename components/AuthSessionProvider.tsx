'use client'

import { SessionProvider } from 'next-auth/react'
import { SESSION_RECHECK_MS } from '@/lib/sessionConfig'

export default function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  // Re-chequea la sesión cada 5 minutos (y al volver a la pestaña): así el
  // rol nuevo (p. ej. aprobado como facilitador) llega sin re-loguearse.
  return <SessionProvider refetchInterval={SESSION_RECHECK_MS / 1000}>{children}</SessionProvider>
}
