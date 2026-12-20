import { ButtonLink, EmptyState } from '@/components/ui'

export default function NotFound() {
  return (
    <div className="container-page py-16">
      <EmptyState
        title="No encontramos esta página"
        description="Puede que el perfil ya no esté publicado o que el link tenga un error."
        action={<ButtonLink href="/">Ir al buscador</ButtonLink>}
      />
    </div>
  )
}
