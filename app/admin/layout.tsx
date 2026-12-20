import { requireAdmin } from '@/lib/auth-helpers'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts ya filtra por el rol del token; acá se valida contra la base.
  await requireAdmin()
  return <div className="container-page py-10">{children}</div>
}
