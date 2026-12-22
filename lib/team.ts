/**
 * Equipo que impulsa la red (página /quienes-somos).
 * Fotos: archivos en public/equipo/ (cuadradas, ~600×600). Sin foto se
 * muestran las iniciales. `bio: null` muestra "Descripción próximamente".
 */
export type TeamMember = {
  name: string
  /** Ruta pública de la foto, p. ej. '/equipo/maxi.jpg'. */
  photo: string | null
  bio: string | null
}

export const TEAM: TeamMember[] = [
  {
    name: 'Maxi',
    photo: '/equipo/maxi.jpg',
    bio: 'Ex practicante y facilitador, con una necesidad de comunidad y propósito que esta web me ayuda a cumplir.',
  },
  { name: 'Pablo', photo: null, bio: null },
  { name: 'León', photo: null, bio: null },
]
