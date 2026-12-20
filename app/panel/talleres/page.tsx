import { Suspense } from 'react'
import { PageHeader, SkeletonCardGrid } from '@/components/ui'
import { requireFacilitator } from '@/lib/auth-helpers'
import { getProfileByUserId } from '@/db/facilitators/repository'
import { listWorkshopsByProfile } from '@/db/workshops/repository'
import { redirect } from 'next/navigation'
import WorkshopsClient from './WorkshopsClient'

export const metadata = { title: 'Mis talleres y prácticas' }
export const dynamic = 'force-dynamic'

async function WorkshopsSection() {
  const user = await requireFacilitator('/panel/talleres')
  const profile = await getProfileByUserId(user.id)
  if (!profile) redirect('/panel')
  const workshops = await listWorkshopsByProfile(profile.id)
  return <WorkshopsClient workshops={workshops} />
}

export default function TalleresPage() {
  return (
    <>
      <PageHeader title="Mis talleres y prácticas" subtitle="Talleres y círculos de práctica que aparecen en tu perfil público." />
      <Suspense fallback={<SkeletonCardGrid count={2} />}>
        <WorkshopsSection />
      </Suspense>
    </>
  )
}
