'use server'

import { revalidatePath } from 'next/cache'
import { requireAdminNoRedirect } from '@/lib/auth-helpers'
import { requiredApprovals } from '@/lib/constants'
import { reviewApplication } from '@/db/applications/repository'

type Result = { ok: true; message: string } | { ok: false; message: string }

const REASONS = {
  NOT_FOUND: 'La solicitud ya no existe.',
  NOT_PENDING: 'Otra persona del equipo ya la resolvió.',
  OWN_APPLICATION: 'No podés revisar tu propia solicitud.',
} as const

export async function reviewApplicationAction(applicationId: string, decision: 'APPROVE' | 'REJECT', comment: string): Promise<Result> {
  let admin
  try {
    admin = await requireAdminNoRedirect()
  } catch {
    return { ok: false, message: 'No tenés permisos para esto.' }
  }
  if (decision !== 'APPROVE' && decision !== 'REJECT') return { ok: false, message: 'Decisión inválida.' }

  let outcome
  try {
    outcome = await reviewApplication({
      applicationId: String(applicationId),
      adminId: admin.id,
      decision,
      comment: comment.trim().slice(0, 1000) || null,
      required: requiredApprovals(),
    })
  } catch (e) {
    // Dos admins votando a la vez: la transacción serializable hace fallar a uno.
    if (e instanceof Error && 'code' in e && (e as { code?: string }).code === 'P2034') {
      return { ok: false, message: 'Alguien más estaba revisando esta solicitud. Probá de nuevo.' }
    }
    throw e
  }
  if (!outcome.ok) return { ok: false, message: REASONS[outcome.reason] }

  revalidatePath('/admin/solicitudes')
  revalidatePath('/')
  if (outcome.status === 'APPROVED') return { ok: true, message: 'Solicitud aprobada: ya puede entrar a su panel.' }
  if (outcome.status === 'REJECTED') return { ok: true, message: 'Solicitud rechazada.' }
  return { ok: true, message: `Aprobación registrada (${outcome.approvals} de ${outcome.required}).` }
}
