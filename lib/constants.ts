import type { ActivityKind, Certification, Modality } from '@/lib/generated/prisma/enums'

export const SITE_NAME = 'Red CNV Argentina'
export const SITE_TAGLINE = 'Encuentro y práctica'
export const SITE_DESCRIPTION =
  'Encontrá facilitadores de Comunicación Noviolenta cerca tuyo o por nombre, conocé sus talleres y sumate a la red.'

export const PROVINCES = [
  'Ciudad Autónoma de Buenos Aires',
  'Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
] as const

export const MODALITY_LABELS: Record<Modality, string> = {
  PRESENCIAL: 'Presencial',
  VIRTUAL: 'Virtual',
  HIBRIDO: 'Presencial y virtual',
}

export const ACTIVITY_KIND_LABELS: Record<ActivityKind, string> = {
  TALLER: 'Taller',
  PRACTICA: 'Práctica',
}

export const ACTIVITY_KIND_PLURAL: Record<ActivityKind, string> = {
  TALLER: 'Talleres',
  PRACTICA: 'Prácticas',
}

export const CERTIFICATION_LABELS: Record<Certification, string> = {
  CNVC_CERTIFIED: 'Formador/a certificado/a CNVC',
  CNVC_IN_PROCESS: 'En proceso de certificación CNVC',
  INDEPENDENT: 'Facilitador/a independiente',
}

/** Radios (km) que ofrece el filtro "cerca mío". */
export const RADIUS_OPTIONS = [10, 25, 50, 100, 300] as const

/** Aprobaciones de admins distintos que necesita una solicitud (env REQUIRED_APPROVALS). */
export function requiredApprovals(): number {
  const n = Number(process.env.REQUIRED_APPROVALS)
  return Number.isInteger(n) && n >= 1 ? n : 1
}
