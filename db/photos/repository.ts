import prisma from '@/lib/prisma'

export async function getPhoto(id: string) {
  return prisma.photo.findUnique({ where: { id } })
}

/** Guarda la foto nueva, la asigna al perfil y borra la anterior (todo o nada). */
export async function replaceProfilePhoto(profileId: string, mimeType: string, data: Uint8Array<ArrayBuffer>) {
  return prisma.$transaction(async (tx) => {
    const profile = await tx.facilitatorProfile.findUniqueOrThrow({ where: { id: profileId }, select: { photoId: true } })
    const photo = await tx.photo.create({ data: { mimeType, data } })
    await tx.facilitatorProfile.update({ where: { id: profileId }, data: { photoId: photo.id } })
    if (profile.photoId) await tx.photo.delete({ where: { id: profile.photoId } })
    return photo
  })
}

export async function removeProfilePhoto(profileId: string) {
  return prisma.$transaction(async (tx) => {
    const profile = await tx.facilitatorProfile.findUniqueOrThrow({ where: { id: profileId }, select: { photoId: true } })
    if (!profile.photoId) return
    await tx.facilitatorProfile.update({ where: { id: profileId }, data: { photoId: null } })
    await tx.photo.delete({ where: { id: profile.photoId } })
  })
}
