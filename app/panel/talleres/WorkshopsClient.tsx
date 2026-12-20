'use client'

import { useCallback, useState, useTransition } from 'react'
import { EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, Badge, Button, EmptyState, Panel, useConfirm } from '@/components/ui'
import { ACTIVITY_KIND_LABELS, MODALITY_LABELS } from '@/lib/constants'
import ActivitySchedule from '@/components/ActivitySchedule'
import { deleteWorkshopAction } from './actions'
import WorkshopForm, { type WorkshopFormData } from './WorkshopForm'

export default function WorkshopsClient({ workshops }: { workshops: WorkshopFormData[] }) {
  // 'new' = form de alta abierto; un id = editando ese taller.
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const close = useCallback(() => setEditing(null), [])

  const { confirm, confirmDialog } = useConfirm()

  const remove = async (w: WorkshopFormData) => {
    const ok = await confirm({
      title: `¿Borrar «${w.title}»?`,
      description: `Se va a quitar de tu perfil junto con sus fechas. No se puede deshacer.`,
      confirmLabel: 'Borrar',
      variant: 'danger',
    })
    if (!ok) return
    setError(null)
    startTransition(async () => {
      const res = await deleteWorkshopAction(w.id)
      if (!res.ok) setError(res.message ?? 'No pudimos borrarlo.')
    })
  }

  return (
    <div className="space-y-4">
      {confirmDialog}
      {editing === 'new' ? (
        <Panel variant="organic">
          <h2 className="mb-4 text-xl font-semibold">Nuevo taller o práctica</h2>
          <WorkshopForm onDone={close} />
        </Panel>
      ) : (
        <Button onClick={() => setEditing('new')}>
          <Plus size={18} aria-hidden /> Cargar taller o práctica
        </Button>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {workshops.length === 0 && editing !== 'new' ? (
        <EmptyState
          title="Todavía no cargaste talleres ni prácticas"
          description="Publicá tus talleres y círculos de práctica para que aparezcan en tu perfil."
        />
      ) : (
        workshops.map((w) =>
          editing === w.id ? (
            <Panel key={w.id} variant="organic">
              <h2 className="mb-4 text-xl font-semibold">Editar {ACTIVITY_KIND_LABELS[w.kind].toLowerCase()}</h2>
              <WorkshopForm workshop={w} onDone={close} />
            </Panel>
          ) : (
            <Panel as="article" key={w.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <Badge variant="primary">{ACTIVITY_KIND_LABELS[w.kind]}</Badge>
                    <Badge variant="tertiary">{MODALITY_LABELS[w.modality]}</Badge>
                    {!w.isPublished && (
                      <Badge variant="warning">
                        <EyeOff size={12} aria-hidden /> Oculto
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold">{w.title}</h3>
                  <div className="mt-1">
                    <ActivitySchedule activity={w} compact />
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(w.id)} disabled={pending}>
                    <Pencil size={14} aria-hidden /> Editar
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => remove(w)} disabled={pending}>
                    <Trash2 size={14} aria-hidden /> Borrar
                  </Button>
                </div>
              </div>
            </Panel>
          )
        )
      )}
    </div>
  )
}
