import { ImageResponse } from 'next/og'
import { BRAND_COLORS, brandLogoSvg } from '@/components/brandLogoSvg'

// Ícono de inicio en iPhone/iPad: iOS no acepta SVG, así que se genera un PNG
// con el mismo logo del header sobre fondo blanco (iOS redondea las esquinas).
// El texto "CNV" va como texto HTML encima: el SVG embebido no puede usar fuentes.
const LOGO = 156
const SCALE = LOGO / 120 // viewBox cuadrado de 120
const OFFSET = (180 - LOGO) / 2
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  const src = `data:image/svg+xml;base64,${Buffer.from(brandLogoSvg({ withText: false })).toString('base64')}`
  // Centro del texto en el logo: x=48, línea base y=47 (+18 por el viewBox que arranca en -18).
  const fontSize = 11.5 * SCALE
  const centerX = OFFSET + 48 * SCALE
  const baseline = OFFSET + (47 + 18) * SCALE
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#ffffff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse solo admite <img> */}
        <img src={src} width={LOGO} height={LOGO} alt="" style={{ position: 'absolute', left: OFFSET, top: OFFSET }} />
        <div
          style={{
            position: 'absolute',
            left: centerX - 40,
            width: 80,
            top: baseline - fontSize * 0.95,
            display: 'flex',
            justifyContent: 'center',
            color: BRAND_COLORS.onPrimary,
            fontSize,
            fontWeight: 700,
            letterSpacing: fontSize * 0.04,
          }}
        >
          CNV
        </div>
      </div>
    ),
    size
  )
}
