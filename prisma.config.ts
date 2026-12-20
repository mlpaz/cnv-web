import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

// Next.js carga .env.local solo, pero las herramientas de Prisma (fuera del
// servidor de Next.js) solo leen .env — lo cargamos a mano.
config({ path: '.env.local' })

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DIRECT_URL'] || process.env['DATABASE_URL'] || '',
  },
})
