/**
 * Crea un admin o promueve una cuenta existente.
 *   pnpm create-admin email@ejemplo.com [contraseña] [Nombre]
 * Sin contraseña, la cuenta entra solo con Google (mismo email).
 */
import 'dotenv/config'
import { config } from 'dotenv'
config({ path: '.env.local' })

async function main() {
  const [emailArg, password, ...nameParts] = process.argv.slice(2)
  if (!emailArg) {
    console.error('Uso: pnpm create-admin email@ejemplo.com [contraseña] [Nombre]')
    process.exit(1)
  }
  const { default: prisma } = await import('../lib/prisma')
  const { hashPassword } = await import('../lib/password')
  const email = emailArg.toLowerCase()
  if (password && password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.')
  const passwordHash = password ? await hashPassword(password) : undefined
  const name = nameParts.join(' ') || undefined

  const user = await prisma.user.upsert({
    where: { email },
    create: { email, role: 'ADMIN', passwordHash: passwordHash ?? null, name: name ?? null },
    update: { role: 'ADMIN', ...(passwordHash ? { passwordHash } : {}), ...(name ? { name } : {}) },
  })
  console.log(`✔ ${user.email} es ADMIN${password ? ' (con contraseña)' : ' (entra con Google)'}`)
  await prisma.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
