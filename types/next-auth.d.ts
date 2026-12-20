import { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: string | null
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role?: string | null
    /** Cuándo se leyó el rol de la base por última vez (ms epoch). */
    userRefreshedAt?: number
  }
}
