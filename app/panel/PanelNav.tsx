'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/panel', label: 'Mi perfil' },
  { href: '/panel/talleres', label: 'Talleres y prácticas' },
]

export default function PanelNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Secciones del panel" className="mb-8 flex flex-wrap gap-1 border-b border-outline-variant pb-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="nav-link" aria-current={pathname === t.href ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
