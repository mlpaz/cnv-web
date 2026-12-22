/**
 * Genera lib/data/localidades.json desde Georef (API oficial de datos.gob.ar,
 * licencia CC BY 4.0): todas las localidades de cada provincia con su
 * centroide, más los límites de la provincia (para hacer zoom).
 *   pnpm exec tsx scripts/build-localidades.ts
 */
import { writeFileSync } from 'node:fs'
import { PROVINCES } from '../lib/constants'

type Localidad = { nombre: string; provincia: { nombre: string }; centroide: { lat: number; lon: number } }

const URL =
  'https://apis.datos.gob.ar/georef/api/localidades?max=5000&campos=nombre,provincia.nombre,centroide.lat,centroide.lon'

/** Nombres de Georef → los de nuestra lista (lib/constants.ts). */
function provinceName(georef: string): (typeof PROVINCES)[number] {
  if (georef.startsWith('Tierra del Fuego')) return 'Tierra del Fuego'
  const p = PROVINCES.find((x) => x === georef)
  if (!p) throw new Error(`Provincia desconocida: ${georef}`)
  return p
}

const r5 = (n: number) => Math.round(n * 1e5) / 1e5

async function main() {
  const res = await fetch(URL, { headers: { 'User-Agent': 'RedCNVArgentina/1.0' }, signal: AbortSignal.timeout(60000) })
  if (!res.ok) throw new Error(`Georef respondió ${res.status}`)
  const data = (await res.json()) as { total: number; localidades: Localidad[] }
  if (data.localidades.length !== data.total) throw new Error('Georef no devolvió todas las localidades')

  const byProvince = new Map<string, Map<string, [string, number, number]>>()
  for (const l of data.localidades) {
    const prov = provinceName(l.provincia.nombre)
    const cities = byProvince.get(prov) ?? new Map()
    // Mismo nombre en dos departamentos: queda el primero (el combo elige por nombre).
    if (!cities.has(l.nombre)) cities.set(l.nombre, [l.nombre, r5(l.centroide.lat), r5(l.centroide.lon)])
    byProvince.set(prov, cities)
  }

  const out: Record<string, unknown> = {
    _fuente: 'Georef — datos.gob.ar (CC BY 4.0). Generado con scripts/build-localidades.ts',
  }
  for (const prov of PROVINCES) {
    const cities = [...(byProvince.get(prov)?.values() ?? [])].sort((a, b) => a[0].localeCompare(b[0], 'es'))
    if (cities.length === 0) throw new Error(`Sin localidades: ${prov}`)
    const lats = cities.map((c) => c[1])
    const lngs = cities.map((c) => c[2])
    // Límites [sur, oeste, norte, este] con un margen de ~10 km.
    const pad = 0.1
    out[prov] = {
      b: [r5(Math.min(...lats) - pad), r5(Math.min(...lngs) - pad), r5(Math.max(...lats) + pad), r5(Math.max(...lngs) + pad)],
      c: cities,
    }
  }
  writeFileSync('lib/data/localidades.json', JSON.stringify(out))
  console.log(`✔ ${data.localidades.length} localidades en ${PROVINCES.length} provincias → lib/data/localidades.json`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
