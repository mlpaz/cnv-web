'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { signOut } from 'next-auth/react'
import { ChevronDown, KeyRound, LayoutDashboard, LogOut, ShieldCheck, UserRound, UserPlus } from 'lucide-react'
import ChangePasswordDialog from '@/components/ChangePasswordDialog'

type Props = {
  displayName: string
  isFacilitator: boolean
  isAdmin: boolean
  pendingCount: number
  profileSlug: string | null
  email: string
  hasPassword: boolean
}

export default function UserMenuClient({ displayName, isFacilitator, isAdmin, pendingCount, profileSlug, email, hasPassword }: Props) {
  const [open, setOpen] = useState(false)
  // Fuera del desplegable: el menú se cierra al elegir, el pop-up queda abierto.
  const [passwordOpen, setPasswordOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="nav-link bg-primary-container text-on-primary-container"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <UserRound size={18} aria-hidden />
        <span className="max-w-[12ch] truncate">{displayName}</span>
        {isAdmin && pendingCount > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-xs text-on-primary">{pendingCount}</span>
        )}
        <ChevronDown size={16} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-[1100] mt-2 w-60 rounded-2xl border border-outline-variant bg-surface p-2 shadow-[var(--shadow-soft-hover)]"
          onClick={() => setOpen(false)}
        >
          {isFacilitator ? (
            <>
              <Link role="menuitem" href="/panel" className={item}>
                <LayoutDashboard size={16} aria-hidden /> Mi panel
              </Link>
              {profileSlug && (
                <Link role="menuitem" href={`/facilitadores/${profileSlug}`} className={item}>
                  <UserRound size={16} aria-hidden /> Ver mi perfil público
                </Link>
              )}
            </>
          ) : (
            <Link role="menuitem" href="/sumate" className={item}>
              <UserPlus size={16} aria-hidden /> Mi solicitud
            </Link>
          )}
          {isAdmin && (
            <Link role="menuitem" href="/admin/solicitudes" className={item}>
              <ShieldCheck size={16} aria-hidden /> Solicitudes
              {pendingCount > 0 && <span className="chip chip--primary ml-auto">{pendingCount}</span>}
            </Link>
          )}
          <button role="menuitem" type="button" className={`${item} w-full`} onClick={() => setPasswordOpen(true)}>
            <KeyRound size={16} aria-hidden /> {hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
          </button>
          <button role="menuitem" type="button" className={`${item} w-full`} onClick={() => signOut({ callbackUrl: '/' })}>
            <LogOut size={16} aria-hidden /> Cerrar sesión
          </button>
        </div>
      )}
      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} hasPassword={hasPassword} email={email} />
    </div>
  )
}
