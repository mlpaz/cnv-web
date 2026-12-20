import prisma from '@/lib/prisma'
import { Prisma, Role } from '@/lib/generated/prisma/client'

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email: email.toLowerCase() } })
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({ where: { id } })
}

export async function createUser(data: { email: string; name?: string | null; passwordHash?: string | null; role?: Role }) {
  return prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      name: data.name ?? null,
      passwordHash: data.passwordHash ?? null,
      role: data.role ?? 'USER',
    },
  })
}

export async function updateUser(id: string, data: Prisma.UserUpdateInput) {
  return prisma.user.update({ where: { id }, data })
}
