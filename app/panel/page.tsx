import { Suspense } from 'react'
import { ExternalLink } from 'lucide-react'
import { Alert, Button, ButtonLink, EmptyState, PageHeader, Panel, SkeletonForm } from '@/components/ui'
import { requireFacilitator } from '@/lib/auth-helpers'
import { getProfileByUserId } from '@/db/facilitators/repository'
import { createOwnProfileAction } from './actions'
import PhotoUploader from './PhotoUploader'
import ProfileFormClient from './ProfileFormClient'

export const metadata = { title: 'Mi perfil' }
export const dynamic = 'force-dynamic'

async function ProfileSection() {
  const user = await requireFacilitator('/panel')
  const profile = await getProfileByUserId(user.id)

  if (!profile) {
    return (
      <EmptyState
        title="Todavía no tenés perfil de facilitador/a"
        description="Como admin podés crearte uno para aparecer también en el buscador."
        action={
          <form action={createOwnProfileAction}>
            <Button type="submit">Crear mi perfil</Button>
          </form>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      {!profile.isPublished && (
        <Alert variant="info">
          Tu perfil está oculto. Completalo y marcá «Mostrar mi perfil en el buscador» para que te encuentren.
        </Alert>
      )}
      {profile.isPublished && (profile.latitude == null || profile.longitude == null) && (
        <Alert variant="warning">
          Todavía no marcaste tu ubicación: aparecés en el buscador pero no en el mapa ni en «Cerca mío». Elegí tu
          ciudad (o barrio) en «Dónde estás» y guardá.
        </Alert>
      )}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <PhotoUploader name={profile.displayName} photoId={profile.photoId} />
          {profile.isPublished && (
            <ButtonLink href={`/facilitadores/${profile.slug}`} variant="outline" size="sm">
              Ver perfil público <ExternalLink size={14} aria-hidden />
            </ButtonLink>
          )}
        </div>
      </Panel>
      <ProfileFormClient
        // Remonta el form con los datos nuevos después de guardar.
        key={profile.updatedAt.toISOString()}
        profile={profile}
      />
    </div>
  )
}

export default function PanelPage() {
  return (
    <>
      <PageHeader title="Mi perfil" subtitle="Lo que cargues acá es lo que ve la gente en tu perfil público." />
      <Suspense fallback={<SkeletonForm fields={8} />}>
        <ProfileSection />
      </Suspense>
    </>
  )
}
