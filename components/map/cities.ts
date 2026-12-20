/**
 * Ciudades que se rotulan en el mapa (capitales de provincia y ciudades
 * grandes). Datos propios: el mapa no depende de tiles ni API keys de terceros.
 * tier 1 = se ve desde zoom 5; tier 2 = desde zoom 7 (evita que se encimen).
 */
export type MapCity = { name: string; lat: number; lng: number; tier: 1 | 2 }

export const MAP_CITIES: MapCity[] = [
  { name: 'Buenos Aires', lat: -34.603, lng: -58.381, tier: 1 },
  { name: 'Córdoba', lat: -31.42, lng: -64.188, tier: 1 },
  { name: 'Rosario', lat: -32.947, lng: -60.639, tier: 1 },
  { name: 'Mendoza', lat: -32.889, lng: -68.845, tier: 1 },
  { name: 'Tucumán', lat: -26.808, lng: -65.217, tier: 1 },
  { name: 'Salta', lat: -24.782, lng: -65.423, tier: 1 },
  { name: 'Mar del Plata', lat: -38.005, lng: -57.543, tier: 1 },
  { name: 'Neuquén', lat: -38.952, lng: -68.059, tier: 1 },
  { name: 'Bariloche', lat: -41.133, lng: -71.31, tier: 1 },
  { name: 'Comodoro Rivadavia', lat: -45.864, lng: -67.497, tier: 1 },
  { name: 'Río Gallegos', lat: -51.623, lng: -69.217, tier: 1 },
  { name: 'Ushuaia', lat: -54.801, lng: -68.303, tier: 1 },
  { name: 'Resistencia', lat: -27.451, lng: -58.987, tier: 1 },
  { name: 'Posadas', lat: -27.367, lng: -55.896, tier: 1 },
  { name: 'Bahía Blanca', lat: -38.719, lng: -62.272, tier: 1 },
  { name: 'La Plata', lat: -34.921, lng: -57.954, tier: 2 },
  { name: 'Santa Fe', lat: -31.633, lng: -60.7, tier: 2 },
  { name: 'Paraná', lat: -31.732, lng: -60.529, tier: 2 },
  { name: 'Corrientes', lat: -27.469, lng: -58.831, tier: 2 },
  { name: 'Formosa', lat: -26.185, lng: -58.175, tier: 2 },
  { name: 'San Salvador de Jujuy', lat: -24.186, lng: -65.299, tier: 2 },
  { name: 'Santiago del Estero', lat: -27.795, lng: -64.261, tier: 2 },
  { name: 'Catamarca', lat: -28.469, lng: -65.779, tier: 2 },
  { name: 'La Rioja', lat: -29.413, lng: -66.856, tier: 2 },
  { name: 'San Juan', lat: -31.537, lng: -68.536, tier: 2 },
  { name: 'San Luis', lat: -33.301, lng: -66.338, tier: 2 },
  { name: 'Santa Rosa', lat: -36.62, lng: -64.29, tier: 2 },
  { name: 'Viedma', lat: -40.813, lng: -62.997, tier: 2 },
  { name: 'Rawson', lat: -43.3, lng: -65.102, tier: 2 },
  { name: 'Puerto Madryn', lat: -42.769, lng: -65.038, tier: 2 },
  { name: 'Río Cuarto', lat: -33.123, lng: -64.349, tier: 2 },
  { name: 'Tandil', lat: -37.321, lng: -59.134, tier: 2 },
]
