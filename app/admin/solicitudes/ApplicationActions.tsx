'use client'

import { useState, useTransition } from 'react'
import { Check, X } from 'lucide-react'
import { Alert, Button, Field, Textarea, useConfirm } from '@/components/ui'
import { reviewApplicationAction } from './actions'

export default function ApplicationActions({ applicationId, alreadyApproved }: { applicationId: string; alreadyApproved: boolean }) {
  const [comment, setComment] = useState('')
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  const { confirm, confirmDialog } = useConfirm()

  const review = async (decision: 'APPROVE' | 'REJECT') => {
    if (decision === 'REJECT') {
      const ok = await confirm({
        title: '¿Rechazar esta solicitud?',
        description: 'La solicitud se cierra y la persona no va a poder entrar al panel. Si más adelante quiere, puede enviar una nueva.',
        confirmLabel: 'Rechazar',
        variant: 'danger',
      })
      if (!ok) return
    }
    startTransition(async () => setResult(await reviewApplicationAction(applicationId, decision, comment)))
  }

  return (
    <div className="space-y-3">
      {confirmDialog}
      <Field label="Comentario interno (opcional)" htmlFor={`comment-${applicationId}`}>
        <Textarea
          id={`comment-${applicationId}`}
          rows={2}
          className="min-h-0"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => review('APPROVE')} disabled={pending || alreadyApproved}>
          <Check size={16} aria-hidden /> {alreadyApproved ? 'Ya la aprobaste' : 'Aprobar'}
        </Button>
        <Button size="sm" variant="danger" onClick={() => review('REJECT')} disabled={pending}>
          <X size={16} aria-hidden /> Rechazar
        </Button>
      </div>
      {result && <Alert variant={result.ok ? 'success' : 'error'}>{result.message}</Alert>}
    </div>
  )
}
