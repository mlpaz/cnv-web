/**
 *   pnpm db:seed
 *
 * 1. Admin (cualquier base): si están SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD en
 *    .env.local, crea o actualiza esa cuenta como ADMIN. La contraseña nunca va
 *    en el código: solo en .env.local (no se sube a git) y en la base como hash.
 * 2. Datos de prueba (solo base local): facilitadores ficticios @ejemplo.com con
 *    contraseña "demo12345" y una solicitud pendiente. Nunca se cargan en una base
 *    remota (Supabase, producción): esa contraseña es pública en el repo.
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

const FACILITATORS = [
  { name: 'Lucía Fernández', city: 'Palermo', province: 'Ciudad Autónoma de Buenos Aires', lat: -34.588, lng: -58.43, modality: 'HIBRIDO', headline: 'Acompaño a parejas y familias a conversar desde la empatía.', cnvc: true },
  { name: 'Martín Gómez', city: 'Rosario', province: 'Santa Fe', lat: -32.947, lng: -60.639, modality: 'PRESENCIAL', headline: 'CNV y mediación de conflictos en equipos de trabajo.' },
  { name: 'Carolina Díaz', city: 'Córdoba', province: 'Córdoba', lat: -31.42, lng: -64.188, modality: 'VIRTUAL', headline: 'Grupos de práctica semanales para quienes recién empiezan.' },
  { name: 'Joaquín Ruiz', city: 'San Carlos de Bariloche', province: 'Río Negro', lat: -41.133, lng: -71.31, modality: 'PRESENCIAL', headline: 'CNV en escuelas: talleres para docentes y familias.' },
  { name: 'Valentina Sosa', city: 'Mendoza', province: 'Mendoza', lat: -32.889, lng: -68.845, modality: 'HIBRIDO', headline: 'CNV para equipos de salud y cuidadores.', cnvc: true },
  { name: 'Diego Herrera', city: 'Salta', province: 'Salta', lat: -24.782, lng: -65.423, modality: 'PRESENCIAL', headline: 'Mediación comunitaria y diálogo en barrios.' },
  { name: 'Florencia Acosta', city: 'Mar del Plata', province: 'Buenos Aires', lat: -38.005, lng: -57.543, modality: 'VIRTUAL', headline: 'Crianza respetuosa y CNV para madres y padres.' },
  { name: 'Tomás Medina', city: 'Neuquén', province: 'Neuquén', lat: -38.952, lng: -68.059, modality: 'HIBRIDO', headline: 'Escucha empática para jóvenes y adolescentes.' },
] as const

/** "YYYY-MM-DD" del próximo `weekday` (0=domingo) a partir de dentro de `fromDays` días. */
function nextWeekday(weekday: number, fromDays: number) {
  const d = new Date(Date.now() + fromDays * 24 * 60 * 60 * 1000)
  while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

function weeklySessions(firstDate: string, count: number, start: string, end: string) {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(`${firstDate}T12:00:00Z`)
    day.setUTCDate(day.getUTCDate() + 7 * i)
    const date = day.toISOString().slice(0, 10)
    return { startsAt: new Date(`${date}T${start}:00-03:00`), endsAt: new Date(`${date}T${end}:00-03:00`) }
  })
}

/** Lugar de una actividad de prueba: cerca del facilitador (corrido ~1 km); las virtuales, sin lugar. */
function activityPlace(
  f: { city: string; province: string; lat: number; lng: number; modality: string },
  address: string,
  dLat: number,
  dLng: number
) {
  if (f.modality === 'VIRTUAL') return {}
  return { address, city: f.city, province: f.province, latitude: f.lat + dLat, longitude: f.lng + dLng }
}

/** Contraseña de todas las cuentas @ejemplo.com del seed. */
const DEMO_PASSWORD = 'demo12345'

/** true si DATABASE_URL apunta a esta máquina (el Postgres de docker-compose). */
function isLocalDatabase() {
  try {
    const host = new URL(process.env.DATABASE_URL ?? '').hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '::1'
  } catch {
    return false
  }
}

async function main() {
  const { default: prisma } = await import('../lib/prisma')
  const { slugify } = await import('../lib/slug')
  const { hashPassword } = await import('../lib/password')

  // 1. Admin desde .env.local
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 8) throw new Error('SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres.')
    const hash = await hashPassword(adminPassword)
    await prisma.user.upsert({
      where: { email: adminEmail },
      create: { email: adminEmail, role: 'ADMIN', passwordHash: hash },
      update: { role: 'ADMIN', passwordHash: hash },
    })
    console.log(`✔ Admin: ${adminEmail}`)
  } else {
    console.log('· Sin SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD: no se crea admin (también podés usar pnpm create-admin).')
  }

  // 2. Datos de prueba: solo en la base local
  if (!isLocalDatabase() || process.env.NODE_ENV === 'production') {
    console.log('· Base remota: no se cargan datos de prueba.')
    await prisma.$disconnect()
    return
  }
  // Contraseña de las cuentas de prueba (solo base local).
  const passwordHash = await hashPassword(DEMO_PASSWORD)

  for (const f of FACILITATORS) {
    const email = `${slugify(f.name)}@ejemplo.com`
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, name: f.name, role: 'FACILITATOR', passwordHash },
      update: { passwordHash },
    })
    const profile = await prisma.facilitatorProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        slug: slugify(f.name),
        displayName: f.name,
        headline: f.headline,
        summary: `${f.headline}\n\nPerfil de prueba generado por el seed.`,
        city: f.city,
        province: f.province,
        latitude: f.lat,
        longitude: f.lng,
        materialsUrl: 'https://drive.google.com/',
        instagram: 'https://instagram.com/',
        isPublished: true,
        isCnvcCertified: 'cnvc' in f,
      },
    })
    // Actividades de prueba: solo si el perfil todavía no tiene ninguna.
    if ((await prisma.workshop.count({ where: { profileId: profile.id } })) === 0) {
      for (const data of [
        {
          kind: 'TALLER' as const,
          title: 'Introducción a la Comunicación Noviolenta',
          description: 'Cuatro encuentros para conocer observaciones, sentimientos, necesidades y peticiones.',
          modality: f.modality,
          scheduleType: 'SESSIONS' as const,
          ...activityPlace(f, 'Biblioteca Popular', -0.006, 0.009),
          price: 'A la gorra',
          // 4 martes seguidos a las 19 hs (hora AR), arrancando en 2 semanas.
          sessions: { create: weeklySessions(nextWeekday(2, 14), 4, '19:00', '21:00') },
        },
        {
          kind: 'PRACTICA' as const,
          title: 'Círculo de práctica',
          description: 'Espacio abierto para practicar escucha empática con situaciones reales.',
          modality: f.modality,
          scheduleType: 'RECURRING' as const,
          recurringWeekday: 4,
          recurringStartTime: '18:30',
          recurringEndTime: '20:00',
          ...activityPlace(f, 'Centro Cultural Barrial', 0.008, -0.007),
          price: 'Gratuito',
        },
      ]) {
        await prisma.workshop.create({ data: { ...data, profileId: profile.id } })
      }
    }
  }

  const applicantEmail = 'aspirante@ejemplo.com'
  const applicant = await prisma.user.upsert({
    where: { email: applicantEmail },
    create: { email: applicantEmail, name: 'Sofía Aspirante', passwordHash },
    update: { passwordHash },
  })
  const hasApp = await prisma.facilitatorApplication.findFirst({ where: { userId: applicant.id } })
  if (!hasApp) {
    await prisma.facilitatorApplication.create({
      data: {
        userId: applicant.id,
        fullName: 'Sofía Aspirante',
        email: applicantEmail,
        city: 'Mendoza',
        province: 'Mendoza',
        motivation: 'Hace tres años practico CNV en un grupo semanal y quiero abrir un espacio en mi ciudad.',
      },
    })
  }

  console.log(`✔ Seed: ${FACILITATORS.length} facilitadores y 1 solicitud pendiente (contraseña: ${DEMO_PASSWORD})`)
  await prisma.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
