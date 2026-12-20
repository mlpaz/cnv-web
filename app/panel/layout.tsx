import { requireFacilitator } from '@/lib/auth-helpers'
import PanelNav from './PanelNav'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts ya exige sesión; acá se valida el rol contra la base.
  const user = await requireFacilitator('/panel')
  return (
    <div className="container-page py-10">
      <span className="kicker mb-2">Backoffice</span>
      <PanelNav email={user.email} hasPassword={!!user.passwordHash} />
      {children}
    </div>
  )
}
