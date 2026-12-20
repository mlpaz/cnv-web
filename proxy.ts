import { type NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { safeRedirectPath } from '@/lib/urls'
import { LOGIN_PATH, loginUrl } from '@/lib/routes'

/**
 * Primera barrera (barata: solo decodifica el JWT). La autorización real se
 * repite en cada layout/action contra la base (lib/auth-helpers.ts).
 *  - /panel: requiere sesión.
 *  - /admin: requiere sesión con rol ADMIN.
 *  - /backoffice/login: si ya hay sesión, vuelve a donde iba.
 */
function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })

  if (pathname === LOGIN_PATH && token) {
    const target = safeRedirectPath(request.nextUrl.searchParams.get('redirect'), '/')
    return NextResponse.redirect(new URL(target, request.url))
  }

  const needsAuth = matchesPrefix(pathname, '/panel') || matchesPrefix(pathname, '/admin')
  if (needsAuth && !token) {
    return NextResponse.redirect(new URL(loginUrl(pathname + search), request.url))
  }

  if (matchesPrefix(pathname, '/admin') && token?.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/panel/:path*', '/admin/:path*', '/backoffice/login'],
}
