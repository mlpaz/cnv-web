'use client'

import Link from 'next/link'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { KeyRound } from 'lucide-react'
import ChangePasswordDialog from '@/components/ChangePasswordDialog'

const TABS = [
  { href: '/panel', label: 'Mi perfil' },
  { href: '/panel/talleres', label: 'Talleres y prácticas' },
]

export default function PanelNav({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const pathname = usePathname()
  const [passwordOpen, setPasswordOpen] = useState(false)
  return (
    <nav aria-label="Secciones del panel" className="mb-8 flex flex-wrap items-center gap-1 border-b border-outline-variant pb-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="nav-link" aria-current={pathname === t.href ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
      <button type="button" className="nav-link ml-auto" onClick={() => setPasswordOpen(true)}>
        <KeyRound size={16} aria-hidden /> {hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
      </button>
      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} hasPassword={hasPassword} email={email} />
    </nav>
  )
}
