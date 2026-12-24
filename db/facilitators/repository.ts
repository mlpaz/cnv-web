import prisma from '@/lib/prisma'
import { Prisma, Modality, ActivityKind } from '@/lib/generated/prisma/client'
import { distanceKm, type LatLng } from '@/lib/geo'
import { slugify } from '@/lib/slug'

/** Solo perfiles visibles: publicados y de usuarios que siguen siendo facilitadores. */
const PUBLIC_WHERE: Prisma.FacilitatorProfileWhereInput = {
  isPublished: true,
  user: { role: { in: ['FACILITATOR', 'ADMIN'] } },
}

const CARD_SELECT = {
  id: true,
  slug: true,
  displayName: true,
  headline: true,
  photoId: true,
  isCnvcCertified: true,
  city: true,
  province: true,
  latitude: true,
  longitude: true,
  // Modalidades de sus talleres publicados (la modalidad es de cada taller).
  workshops: { where: { isPublished: true }, select: { modality: true, kind: true } },
} satisfies Prisma.FacilitatorProfileSelect

type CardRow = Prisma.FacilitatorProfileGetPayload<{ select: typeof CARD_SELECT }>

export type FacilitatorCardData = Omit<CardRow, 'workshops'> & {
  workshopCount: number
  tallerCount: number
  practicaCount: number
  /** Presencial / virtual según sus talleres publicados (un híbrido cuenta para las dos). */
  offersPresencial: boolean
  offersVirtual: boolean
  distanceKm: number | null
}

function toCard({ workshops, ...rest }: CardRow, distance: number | null): FacilitatorCardData {
  return {
    ...rest,
    workshopCount: workshops.length,
    tallerCount: workshops.filter((w) => w.kind === 'TALLER').length,
    practicaCount: workshops.filter((w) => w.kind === 'PRACTICA').length,
    offersPresencial: workshops.some((w) => w.modality !== 'VIRTUAL'),
    offersVirtual: workshops.some((w) => w.modality !== 'PRESENCIAL'),
    distanceKm: distance,
  }
}

export type FacilitatorSearch = {
  q?: string
  province?: string
  /** Solo quienes tengan algún taller publicado de esta modalidad (HIBRIDO cuenta para las dos). */
  modality?: Modality
  /** Solo quienes tengan algún taller o práctica publicada (combinable con `modality`: la misma actividad). */
  kind?: ActivityKind
  /** Ordena por distancia a este punto. */
  near?: LatLng | null
  /** Con `near`: descarta los que estén más lejos (y los que no cargaron ubicación). */
  radiusKm?: number | null
}

const MAX_RESULTS = 300

/**
 * Busca facilitadores por nombre/ciudad/enfoque y filtros. La distancia se
 * calcula en memoria: alcanza para algunos miles de perfiles. Si la red crece
 * mucho más, pasar a PostGIS (ST_DWithin) manteniendo esta firma.
 */
export async function searchFacilitators(params: FacilitatorSearch): Promise<FacilitatorCardData[]> {
  const q = params.q?.trim()
  const where: Prisma.FacilitatorProfileWhereInput = {
    ...PUBLIC_WHERE,
    ...(params.province ? { province: params.province } : {}),
    ...(params.modality || params.kind
      ? {
          workshops: {
            some: {
              isPublished: true,
              ...(params.kind ? { kind: params.kind } : {}),
              ...(params.modality
                ? { modality: { in: params.modality === 'HIBRIDO' ? ['HIBRIDO'] : [params.modality, 'HIBRIDO'] } }
                : {}),
            },
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { displayName: { contains: q, mode: 'insensitive' } },
            { headline: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { summary: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  }

  const rows = await prisma.facilitatorProfile.findMany({
    where,
    select: CARD_SELECT,
    orderBy: { displayName: 'asc' },
    take: MAX_RESULTS,
  })

  const near = params.near
  if (!near) return rows.map((r) => toCard(r, null))

  const withDistance = rows.map((r) =>
    toCard(r, r.latitude != null && r.longitude != null ? distanceKm(near, { lat: r.latitude, lng: r.longitude }) : null)
  )
  const radius = params.radiusKm
  const filtered = radius ? withDistance.filter((r) => r.distanceKm != null && r.distanceKm <= radius) : withDistance
  // Los que no cargaron ubicación van al final.
  return filtered.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
}

export async function countPublicFacilitators() {
  return prisma.facilitatorProfile.count({ where: PUBLIC_WHERE })
}

export async function getPublicProfileBySlug(slug: string) {
  return prisma.facilitatorProfile.findFirst({
    where: { slug, ...PUBLIC_WHERE },
    include: {
      workshops: {
        where: { isPublished: true },
        include: { sessions: { orderBy: { startsAt: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  })
}

export async function getProfileByUserId(userId: string) {
  return prisma.facilitatorProfile.findUnique({ where: { userId } })
}

export async function updateProfile(userId: string, data: Prisma.FacilitatorProfileUpdateInput) {
  return prisma.facilitatorProfile.update({ where: { userId }, data })
}

/** Slug libre a partir del nombre: "ana-perez", "ana-perez-2", … */
export async function uniqueSlug(name: string, tx: Prisma.TransactionClient = prisma): Promise<string> {
  const base = slugify(name)
  for (let i = 1; i < 1000; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`
    const taken = await tx.facilitatorProfile.findUnique({ where: { slug: candidate }, select: { id: true } })
    if (!taken) return candidate
  }
  return `${base}-${Date.now().toString(36)}`
}

/** Perfil vacío (oculto) para un admin que quiere aparecer también como facilitador. */
export async function createEmptyProfile(userId: string, displayName: string) {
  return prisma.facilitatorProfile.create({
    data: { userId, displayName, slug: await uniqueSlug(displayName), isPublished: false },
  })
}
