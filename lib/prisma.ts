import { PrismaClient } from './generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

const connectionString = process.env.DATABASE_URL
// Sin URL, el driver pg se conecta en silencio a localhost:5432 con el usuario
// del sistema y falla con errores confusos: mejor cortar con un mensaje claro.
if (!connectionString) {
  throw new Error(
    'Falta DATABASE_URL. Creá .env.local a partir de env.example.txt (cp env.example.txt .env.local) y reiniciá `pnpm dev`.'
  )
}

const adapter = new PrismaPg({ connectionString })
const prisma = globalForPrisma.prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma
