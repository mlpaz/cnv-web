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
  {
    name: 'Pablo',
    photo: '/equipo/pablo.jpg',
    bio: 'Facilito espacios vivenciales de CNV y Gestalt para pasar del juicio a la conexión real. Fotógrafo y promotor de redes comunitarias.',
  },
  { name: 'León', photo: null, bio: null },
]
