import prisma from '@/lib/prisma'
import type { WorkshopInput } from '@/lib/validation'

type SessionData = { startsAt: Date; endsAt: Date | null }

const SESSIONS_INCLUDE = { sessions: { orderBy: { startsAt: 'asc' as const } } }

export async function listWorkshopsByProfile(profileId: string) {
  return prisma.workshop.findMany({
    where: { profileId },
    include: SESSIONS_INCLUDE,
    orderBy: { createdAt: 'desc' },
  })
}

export type WorkshopWithSessions = Awaited<ReturnType<typeof listWorkshopsByProfile>>[number]

export async function createWorkshop(profileId: string, input: WorkshopInput) {
  return prisma.workshop.create({
    data: {
      ...input.data,
      profileId,
      sessions: { create: input.sessions satisfies SessionData[] },
    },
  })
}

/**
 * Las mutaciones filtran también por profileId: un facilitador nunca puede
 * tocar una actividad ajena aunque mande otro id. Devuelven el count (0 = no era suya).
 * Los encuentros se reemplazan completos (la lista del form es la fuente de verdad).
 */
export async function updateWorkshop(profileId: string, id: string, input: WorkshopInput) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.workshop.updateMany({ where: { id, profileId }, data: input.data })
    if (count === 0) return 0
    await tx.workshopSession.deleteMany({ where: { workshopId: id } })
    if (input.sessions.length > 0) {
      await tx.workshopSession.createMany({ data: input.sessions.map((s) => ({ ...s, workshopId: id })) })
    }
    return count
  })
}

export async function deleteWorkshop(profileId: string, id: string) {
  const { count } = await prisma.workshop.deleteMany({ where: { id, profileId } })
  return count
}
