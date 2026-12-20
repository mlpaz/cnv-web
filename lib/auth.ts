import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { getUserByEmail, createUser } from '@/db/users/repository'
import { verifyPassword } from '@/lib/password'
import { emailSchema } from '@/lib/validation'
import { isRateLimited } from '@/lib/rateLimit'
import { SESSION_MAX_AGE_MS, SESSION_RECHECK_MS } from '@/lib/sessionConfig'
import { LOGIN_PATH } from '@/lib/routes'

// Cada cuánto se confía en el rol guardado en el token antes de releer la base.
const USER_REFRESH_MS = SESSION_RECHECK_MS - 15 * 1000

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_ID || '',
      clientSecret: process.env.GOOGLE_SECRET || '',
    }),
    CredentialsProvider({
      id: 'credentials',
      name: 'Email y contraseña',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Contraseña', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = emailSchema.safeParse(credentials?.email)
        const password = credentials?.password
        if (!parsed.success || !password) return null
        const email = parsed.data
        if (isRateLimited('login', email)) throw new Error('RATE_LIMITED')

        const user = await getUserByEmail(email)
        // Cuentas creadas con Google no tienen contraseña: tienen que entrar con Google.
        if (!user?.passwordHash) return null
        if (!(await verifyPassword(password, user.passwordHash))) return null
        return { id: user.id, email: user.email, name: user.name }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: SESSION_MAX_AGE_MS / 1000,
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: LOGIN_PATH,
    error: LOGIN_PATH,
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== 'google') return true

      // Google: solo emails verificados. Si la cuenta no existe se crea como
      // USER; el rol de facilitador llega solo con la aprobación de un admin.
      const googleProfile = profile as { email?: string; email_verified?: boolean; name?: string } | undefined
      if (!googleProfile?.email || googleProfile.email_verified !== true) return false
      const email = googleProfile.email.toLowerCase()
      const existing = await getUserByEmail(email)
      if (!existing) await createUser({ email, name: googleProfile.name ?? null })
      return true
    },
    // Corre en cada lectura de sesión: solo va a la base al loguearse, con
    // update() o cada USER_REFRESH_MS (p. ej. cuando un admin aprobó la solicitud).
    async jwt({ token, user: signedInUser, trigger }) {
      const stale = !token.userRefreshedAt || Date.now() - token.userRefreshedAt > USER_REFRESH_MS
      if (token.email && (signedInUser || trigger === 'update' || stale)) {
        const user = await getUserByEmail(token.email.toLowerCase())
        // token.sub es el id de Google al entrar con Google: lo pisamos con el nuestro.
        if (user) {
          token.sub = user.id
          token.name = user.name ?? token.name
        }
        token.role = user?.role ?? null
        token.userRefreshedAt = Date.now()
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string
        session.user.role = token.role ?? null
      }
      return session
    },
  },
}
