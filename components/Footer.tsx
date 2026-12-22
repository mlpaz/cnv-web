import Link from 'next/link'
import { SITE_NAME } from '@/lib/constants'

export default function Footer() {
  return (
    <footer className="mt-auto bg-footer text-white/85">
      <div className="container-page py-12">
        <div className="grid gap-8 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <h2 className="font-headline text-xl text-white">{SITE_NAME}</h2>
            <p className="mt-2 max-w-[48ch] text-sm">
              Un espacio comunitario para acercar la Comunicación Noviolenta a personas, grupos y proyectos de toda la
              Argentina.
            </p>
          </div>
          <div>
            <h3 className="font-headline text-base text-white">Explorá</h3>
            <ul className="mt-2 space-y-1 text-sm">
              <li>
                <Link className="hover:text-white hover:underline" href="/">
                  Buscar
                </Link>
              </li>
              <li>
                <Link className="hover:text-white hover:underline" href="/?cerca=1">
                  Cerca mío
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="font-headline text-base text-white">Participá</h3>
            <ul className="mt-2 space-y-1 text-sm">
              <li>
                <Link className="hover:text-white hover:underline" href="/sumate">
                  Sumate como facilitador/a
                </Link>
              </li>
              <li>
                <Link className="hover:text-white hover:underline" href="/contacto">
                  Quiénes somos y contacto
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-white/15 pt-6 text-xs leading-relaxed text-white/65">
          Aviso aclaratorio: {SITE_NAME} es una red comunitaria independiente creada para facilitar el encuentro y la
          difusión de prácticas vinculadas a la Comunicación Noviolenta en el país, y no es un sitio oficial del Center for
          Nonviolent Communication (CNVC). Los contenidos se basan en el trabajo del Dr. Marshall Rosenberg.
        </p>
      </div>
    </footer>
  )
}
