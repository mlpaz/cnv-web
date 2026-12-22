'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  HeartHandshake,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react'
import { LOGIN_PATH } from '@/lib/routes'

type Props = {
  /** null = sin sesión */
  user: {
    displayName: string
    isFacilitator: boolean
    isAdmin: boolean
    pendingCount: number
    profileSlug: string | null
  } | null
}

/**
 * Menú del header en celulares (< md): botón ☰ que despliega un panel con
 * las mismas opciones que la navegación de escritorio y el menú de usuario.
 */
export default function MobileMenuClient({ user }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement>(null)

  // Se cierra al navegar, con Esc o tocando afuera.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [open])

  const item =
    'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-base font-semibold text-on-surface hover:bg-surface-container'
  const close = () => setOpen(false)

  return (
    <div ref={rootRef} className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-primary hover:bg-surface-container"
      >
        {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
        {!open && user?.isAdmin && user.pendingCount > 0 && (
          <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-surface" aria-hidden />
        )}
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Menú"
          className="absolute inset-x-0 top-full z-[1100] border-b border-outline-variant bg-surface px-4 pb-4 pt-2 shadow-[var(--shadow-soft-hover)]"
        >
          <ul className="space-y-1">
            <li>
              <Link href="/" className={item} onClick={close}>
                <Search size={20} aria-hidden className="text-tertiary" /> Buscar
              </Link>
            </li>
            {!user?.isFacilitator && (
              <li>
                <Link href="/sumate" className={item} onClick={close}>
                  <UserPlus size={20} aria-hidden className="text-tertiary" /> {user ? 'Mi solicitud' : 'Sumate como facilitador/a'}
                </Link>
              </li>
            )}

            <li>
              <Link href="/contacto" className={item} onClick={close}>
                <Info size={20} aria-hidden className="text-tertiary" /> Quiénes somos y contacto
              </Link>
            </li>
            {user ? (
              <>
                <li className="mt-2 border-t border-outline-variant pt-3">
                  <p className="px-3 pb-1 font-label text-xs uppercase tracking-[0.08em] text-on-surface-variant">
                    <UserRound size={13} aria-hidden className="mr-1 inline" />
                    {user.displayName}
                  </p>
                </li>
                {user.isFacilitator && (
                  <li>
                    <Link href="/panel" className={item} onClick={close}>
                      <LayoutDashboard size={20} aria-hidden className="text-tertiary" /> Mi panel
                    </Link>
                  </li>
                )}
                {user.profileSlug && (
                  <li>
                    <Link href={`/facilitadores/${user.profileSlug}`} className={item} onClick={close}>
                      <UserRound size={20} aria-hidden className="text-tertiary" /> Ver mi perfil público
                    </Link>
                  </li>
                )}
                {user.isAdmin && (
                  <li>
                    <Link href="/admin/solicitudes" className={item} onClick={close}>
                      <ShieldCheck size={20} aria-hidden className="text-tertiary" /> Solicitudes
                      {user.pendingCount > 0 && <span className="chip chip--primary ml-auto">{user.pendingCount}</span>}
                    </Link>
                  </li>
                )}
                <li>
                  <button type="button" className={item} onClick={() => signOut({ callbackUrl: '/' })}>
                    <LogOut size={20} aria-hidden className="text-tertiary" /> Cerrar sesión
                  </button>
                </li>
              </>
            ) : (
              <li className="pt-2">
                <Link
                  href={LOGIN_PATH}
                  onClick={close}
                  className="btn btn--primary btn--block min-h-12 text-base"
                >
                  <HeartHandshake size={20} aria-hidden /> Soy facilitador/a
                </Link>
              </li>
            )}
          </ul>
        </nav>
      )}

    </div>
  )
}
