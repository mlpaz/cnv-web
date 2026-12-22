import { HeartHandshake, Mail } from 'lucide-react'
import { ButtonLink, Panel } from '@/components/ui'
import { CONTACT_EMAIL, SITE_NAME } from '@/lib/constants'
import { TEAM, type TeamMember } from '@/lib/team'
import CopyEmailButton from './CopyEmailButton'

export const metadata = {
  title: 'Quiénes somos y contacto',
  description: `Las personas que impulsan ${SITE_NAME}. Escribinos a ${CONTACT_EMAIL}.`,
}

function MemberPhoto({ member }: { member: TeamMember }) {
  if (member.photo) {
    // eslint-disable-next-line @next/next/no-img-element -- foto estática de public/equipo
    return <img src={member.photo} alt={`Foto de ${member.name}`} className="h-36 w-36 rounded-full object-cover shadow-[var(--shadow-soft)]" />
  }
  const initials = member.name
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase())
    .slice(0, 2)
    .join('')
  return (
    <span
      aria-hidden
      className="inline-flex h-36 w-36 items-center justify-center rounded-full bg-primary-container font-headline text-5xl font-bold text-on-primary-container shadow-[var(--shadow-soft)]"
    >
      {initials}
    </span>
  )
}

/** Contacto arriba y Quiénes somos abajo, en una sola página. */
export default function ContactoPage() {
  return (
    <>
      <section id="escribinos" className="hero-bg scroll-mt-4 border-b border-outline-variant">
        <div className="container-page grid gap-10 py-12 sm:py-16 md:grid-cols-2 md:items-center">
          <div>
            <span className="kicker mb-2">
              <Mail size={15} aria-hidden /> Contacto
            </span>
            <h1 className="page-title">Escribinos</h1>
            <p className="page-lede">
              ¿Tenés una consulta, una propuesta o querés sumar tu espacio a {SITE_NAME}? Mandanos un mail y te respondemos a
              la brevedad.
            </p>
          </div>
          <Panel variant="organic" className="text-center">
            <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-primary">
              <Mail size={26} aria-hidden />
            </span>
            <p className="field-label">Nuestro email</p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="block break-all font-headline text-2xl font-semibold text-primary hover:underline sm:text-3xl"
            >
              {CONTACT_EMAIL}
            </a>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <ButtonLink href={`mailto:${CONTACT_EMAIL}`}>
                <Mail size={18} aria-hidden /> Escribir un mail
              </ButtonLink>
              <CopyEmailButton email={CONTACT_EMAIL} />
            </div>
          </Panel>
        </div>
      </section>

      <section id="quienes-somos" className="container-page scroll-mt-4 py-12 sm:py-16">
        <span className="kicker mb-2">
          <HeartHandshake size={15} aria-hidden /> Quiénes somos
        </span>
        <h2 className="page-title max-w-[24ch]">Las personas detrás de la red</h2>
        <p className="page-lede mb-10">
          {SITE_NAME} es un proyecto comunitario: lo armamos entre personas que practican y facilitan Comunicación
          Noviolenta, para que sea más fácil encontrarse.
        </p>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM.map((m) => (
            <li key={m.name}>
              <Panel as="article" variant="organic" className="flex h-full flex-col items-center gap-4 text-center">
                <MemberPhoto member={m} />
                <h3 className="text-2xl font-semibold">{m.name}</h3>
                {m.bio ? (
                  <p className="text-on-surface-variant">{m.bio}</p>
                ) : (
                  <p className="italic text-on-surface-variant/70">Descripción próximamente.</p>
                )}
              </Panel>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex justify-center">
          <ButtonLink href="/sumate" variant="outline">
            Sumate como facilitador/a
          </ButtonLink>
        </div>
      </section>
    </>
  )
}
