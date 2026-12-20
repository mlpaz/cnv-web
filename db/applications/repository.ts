import prisma from '@/lib/prisma'
import { ApplicationStatus, Prisma } from '@/lib/generated/prisma/client'
import { uniqueSlug } from '@/db/facilitators/repository'

export type ApplicationData = {
  fullName: string
  email: string
  phone: string | null
  city: string
  province: string
  motivation: string
  experience: string | null
}

export async function getLatestApplicationForUser(userId: string) {
  return prisma.facilitatorApplication.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } })
}

export async function createApplication(userId: string, data: ApplicationData) {
  return prisma.facilitatorApplication.create({ data: { ...data, userId } })
}

/** Cuenta nueva con contraseña + su solicitud, en una sola transacción. */
export async function createUserWithApplication(user: { email: string; passwordHash: string }, data: ApplicationData) {
  return prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { email: user.email, passwordHash: user.passwordHash, name: data.fullName },
    })
    await tx.facilitatorApplication.create({ data: { ...data, userId: created.id } })
    return created
  })
}

export async function listApplications(status: ApplicationStatus) {
  return prisma.facilitatorApplication.findMany({
    where: { status },
    orderBy: { createdAt: status === 'PENDING' ? 'asc' : 'desc' },
    take: status === 'PENDING' ? 500 : 50,
    include: {
      reviews: { include: { admin: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: 'asc' } },
    },
  })
}

export async function countPendingApplications() {
  return prisma.facilitatorApplication.count({ where: { status: 'PENDING' } })
}

export type ReviewOutcome =
  | { ok: true; status: ApplicationStatus; approvals: number; required: number }
  | { ok: false; reason: 'NOT_FOUND' | 'NOT_PENDING' | 'OWN_APPLICATION' }

/**
 * Registra el voto de un admin. Rechazo → la solicitud se cierra. Aprobación →
 * si junta `required` aprobaciones distintas, el usuario pasa a FACILITATOR y
 * se le crea el perfil con los datos de la solicitud. Un admin puede cambiar
 * su propio voto mientras la solicitud siga pendiente.
 */
export async function reviewApplication(params: {
  applicationId: string
  adminId: string
  decision: 'APPROVE' | 'REJECT'
  comment: string | null
  required: number
}): Promise<ReviewOutcome> {
  return prisma.$transaction(
    async (tx) => {
      const app = await tx.facilitatorApplication.findUnique({ where: { id: params.applicationId } })
      if (!app) return { ok: false, reason: 'NOT_FOUND' }
      if (app.status !== 'PENDING') return { ok: false, reason: 'NOT_PENDING' }
      if (app.userId === params.adminId) return { ok: false, reason: 'OWN_APPLICATION' }

      await tx.applicationReview.upsert({
        where: { applicationId_adminId: { applicationId: app.id, adminId: params.adminId } },
        create: { applicationId: app.id, adminId: params.adminId, decision: params.decision, comment: params.comment },
        update: { decision: params.decision, comment: params.comment, createdAt: new Date() },
      })

      if (params.decision === 'REJECT') {
        await tx.facilitatorApplication.update({ where: { id: app.id }, data: { status: 'REJECTED', decidedAt: new Date() } })
        return { ok: true, status: 'REJECTED', approvals: 0, required: params.required }
      }

      const approvals = await tx.applicationReview.count({ where: { applicationId: app.id, decision: 'APPROVE' } })
      if (approvals < params.required) return { ok: true, status: 'PENDING', approvals, required: params.required }

      await tx.facilitatorApplication.update({ where: { id: app.id }, data: { status: 'APPROVED', decidedAt: new Date() } })
      const user = await tx.user.findUniqueOrThrow({ where: { id: app.userId } })
      if (user.role === 'USER') await tx.user.update({ where: { id: user.id }, data: { role: 'FACILITATOR' } })

      const existingProfile = await tx.facilitatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } })
      if (!existingProfile) {
        await tx.facilitatorProfile.create({
          data: {
            userId: user.id,
            slug: await uniqueSlug(app.fullName, tx),
            displayName: app.fullName,
            city: app.city,
            province: app.province,
            // Arranca oculto: se publica cuando el facilitador completa su perfil.
            isPublished: false,
          },
        })
      }
      return { ok: true, status: 'APPROVED', approvals, required: params.required }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  )
}

export async function countApprovals(applicationId: string) {
  return prisma.applicationReview.count({ where: { applicationId, decision: 'APPROVE' } })
}
