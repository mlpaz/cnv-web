/**
 * Datos de prueba para desarrollo local: facilitadores ficticios (emails
 * @ejemplo.com, sin contraseña) y una solicitud pendiente. No correr en producción.
 *   pnpm db:seed
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

const FACILITATORS = [
  { name: 'Lucía Fernández', city: 'Palermo, CABA', province: 'Ciudad Autónoma de Buenos Aires', lat: -34.588, lng: -58.43, modality: 'HIBRIDO', certification: 'CNVC_CERTIFIED', headline: 'Acompaño a parejas y familias a conversar desde la empatía.' },
  { name: 'Martín Gómez', city: 'Rosario', province: 'Santa Fe', lat: -32.947, lng: -60.639, modality: 'PRESENCIAL', certification: 'INDEPENDENT', headline: 'CNV y mediación de conflictos en equipos de trabajo.' },
  { name: 'Carolina Díaz', city: 'Córdoba', province: 'Córdoba', lat: -31.42, lng: -64.188, modality: 'VIRTUAL', certification: 'CNVC_IN_PROCESS', headline: 'Grupos de práctica semanales para quienes recién empiezan.' },
  { name: 'Joaquín Ruiz', city: 'San Carlos de Bariloche', province: 'Río Negro', lat: -41.133, lng: -71.31, modality: 'PRESENCIAL', certification: 'INDEPENDENT', headline: 'CNV en escuelas: talleres para docentes y familias.' },
  { name: 'Valentina Sosa', city: 'Mendoza', province: 'Mendoza', lat: -32.889, lng: -68.845, modality: 'HIBRIDO', certification: 'CNVC_CERTIFIED', headline: 'CNV para equipos de salud y cuidadores.' },
  { name: 'Diego Herrera', city: 'Salta', province: 'Salta', lat: -24.782, lng: -65.423, modality: 'PRESENCIAL', certification: 'INDEPENDENT', headline: 'Mediación comunitaria y diálogo en barrios.' },
  { name: 'Florencia Acosta', city: 'Mar del Plata', province: 'Buenos Aires', lat: -38.005, lng: -57.543, modality: 'VIRTUAL', certification: 'CNVC_IN_PROCESS', headline: 'Crianza respetuosa y CNV para madres y padres.' },
  { name: 'Tomás Medina', city: 'Neuquén', province: 'Neuquén', lat: -38.952, lng: -68.059, modality: 'HIBRIDO', certification: 'INDEPENDENT', headline: 'Escucha empática para jóvenes y adolescentes.' },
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

/** Contraseña de todas las cuentas @ejemplo.com del seed. */
const DEMO_PASSWORD = 'demo12345'

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('El seed es solo para desarrollo.')
  const { default: prisma } = await import('../lib/prisma')
  const { slugify } = await import('../lib/slug')
  const { hashPassword } = await import('../lib/password')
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
        certification: f.certification,
        materialsUrl: 'https://drive.google.com/',
        instagram: 'https://instagram.com/',
        isPublished: true,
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
          city: f.city,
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
          city: f.city,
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
