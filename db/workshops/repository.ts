import prisma from '@/lib/prisma'
import type { Prisma, Modality, ActivityKind } from '@/lib/generated/prisma/client'
import type { WorkshopInput } from '@/lib/validation'
import { distanceKm, type LatLng } from '@/lib/geo'
import { nextOccurrence } from '@/lib/schedule'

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

// ---------------------------------------------------------------------------
// Búsqueda pública de actividades (buscador en modo "Actividades")

const ACTIVITY_CARD_INCLUDE = {
  sessions: { orderBy: { startsAt: 'asc' as const }, select: { startsAt: true, endsAt: true } },
  profile: { select: { slug: true, displayName: true, photoId: true } },
} satisfies Prisma.WorkshopInclude

type ActivityRow = Prisma.WorkshopGetPayload<{ include: typeof ACTIVITY_CARD_INCLUDE }>
export type ActivityCardData = Omit<ActivityRow, 'createdAt' | 'updatedAt' | 'profileId' | 'description'> & {
  description: string
  distanceKm: number | null
}

export type ActivitySearch = {
  q?: string
  province?: string
  modality?: Modality
  kind?: ActivityKind
  near?: LatLng | null
  radiusKm?: number | null
}

const MAX_ACTIVITY_RESULTS = 500

/**
 * Talleres y prácticas publicados de facilitadores visibles. Se excluyen los
 * talleres terminados (todos sus encuentros ya pasaron). Orden: por distancia
 * con `near`; si no, por próximo encuentro.
 */
export async function searchActivities(params: ActivitySearch): Promise<ActivityCardData[]> {
  const q = params.q?.trim()
  const where: Prisma.WorkshopWhereInput = {
    isPublished: true,
    profile: { isPublished: true, user: { role: { in: ['FACILITATOR', 'ADMIN'] } } },
    ...(params.kind ? { kind: params.kind } : {}),
    ...(params.province ? { province: params.province } : {}),
    // HIBRIDO cuenta para presencial y para virtual.
    ...(params.modality
      ? { modality: { in: params.modality === 'HIBRIDO' ? ['HIBRIDO'] : [params.modality, 'HIBRIDO'] } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { address: { contains: q, mode: 'insensitive' } },
            { profile: { displayName: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  }

  const rows = await prisma.workshop.findMany({
    where,
    include: ACTIVITY_CARD_INCLUDE,
    orderBy: { createdAt: 'desc' },
    take: MAX_ACTIVITY_RESULTS,
  })

  const now = new Date()
  const active = rows
    .map((r) => ({ row: r, next: nextOccurrence(r, now) }))
    // Un taller con fechas que ya terminó no se muestra en el buscador.
    .filter(({ row, next }) => !(row.scheduleType === 'SESSIONS' && next === null))

  const near = params.near
  const withDistance = active.map(({ row, next }) => {
    const { createdAt: _c, updatedAt: _u, profileId: _p, ...rest } = row
    const distance =
      near && row.latitude != null && row.longitude != null ? distanceKm(near, { lat: row.latitude, lng: row.longitude }) : null
    return { card: { ...rest, distanceKm: distance } as ActivityCardData, next }
  })

  if (near) {
    const radius = params.radiusKm
    return withDistance
      .filter(({ card }) => !radius || (card.distanceKm != null && card.distanceKm <= radius))
      .sort((a, b) => (a.card.distanceKm ?? Infinity) - (b.card.distanceKm ?? Infinity))
      .map(({ card }) => card)
  }
  return withDistance
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity))
    .map(({ card }) => card)
}
