import Link from 'next/link'
import { HeartHandshake } from 'lucide-react'
import BrandLogo from '@/components/BrandLogo'
import UserMenuClient from '@/components/UserMenuClient'
import { getUser } from '@/lib/auth-helpers'
import { isAdminUser, isFacilitatorUser } from '@/lib/roles'
import { SITE_NAME, SITE_TAGLINE } from '@/lib/constants'
import { LOGIN_PATH } from '@/lib/routes'
import { getProfileByUserId } from '@/db/facilitators/repository'
import { countPendingApplications } from '@/db/applications/repository'

export default async function Header() {
  const user = await getUser()
  const isAdmin = isAdminUser(user)
  const isFacilitator = isFacilitatorUser(user)
  const [profile, pendingCount] = user
    ? await Promise.all([
        isFacilitator ? getProfileByUserId(user.id) : null,
        isAdmin ? countPendingApplications() : 0,
      ])
    : [null, 0]

  const displayName = user ? user.name?.split(' ')[0] || user.email.split('@')[0] : ''

  return (
    <header className="border-b border-outline-variant bg-surface">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 no-underline" aria-label={`${SITE_NAME} - Inicio`}>
          <BrandLogo className="h-10 w-14 shrink-0" />
          <span className="flex flex-col leading-tight">
            <span className="font-headline text-xl font-bold text-primary">{SITE_NAME}</span>
            <span className="font-label text-[0.7rem] uppercase tracking-[0.08em] text-tertiary">{SITE_TAGLINE}</span>
          </span>
        </Link>
        <nav aria-label="Navegación principal">
          <ul className="flex flex-wrap items-center gap-1">
            <li>
              <Link className="nav-link" href="/">
                Buscar facilitadores
              </Link>
            </li>
            {!isFacilitator && (
              <li>
                <Link className="nav-link" href="/sumate">
                  Sumate como facilitador/a
                </Link>
              </li>
            )}
            <li>
              {user ? (
                <UserMenuClient
                  displayName={displayName}
                  isFacilitator={isFacilitator}
                  isAdmin={isAdmin}
                  pendingCount={pendingCount}
                  profileSlug={profile?.slug ?? null}
                  email={user.email}
                  hasPassword={!!user.passwordHash}
                />
              ) : (
                // Acceso al backoffice para facilitadores (y admins).
                <Link className="nav-link bg-primary-container px-4 text-on-primary-container" href={LOGIN_PATH}>
                  <HeartHandshake size={18} aria-hidden /> Soy facilitador/a
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
