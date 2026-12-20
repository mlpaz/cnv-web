/**
 * El logo del header (components/BrandLogo.tsx) como SVG autónomo, con los
 * colores en hex: en la pestaña del navegador o en el ícono de iOS no existen
 * las variables CSS de la página. Lo usan app/icon.svg (copia estática) y
 * app/apple-icon.tsx. Si cambia el logo, actualizar los tres.
 *
 * El viewBox original es 120×84; acá se centra en un lienzo cuadrado 120×120.
 */
export const BRAND_COLORS = {
  primary: '#1b4d89',
  primaryContainer: '#e3ecf8',
  tertiary: '#1f5f78',
  onSurface: '#142642',
  onPrimary: '#ffffff',
}

/** `withText: false` omite "CNV" (el generador de PNG no tiene fuentes para texto SVG). */
export function brandLogoSvg({ background, withText = true }: { background?: string; withText?: boolean } = {}) {
  const c = BRAND_COLORS
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -18 120 120" width="120" height="120">
${background ? `<rect x="0" y="-18" width="120" height="120" fill="${background}"/>` : ''}
<ellipse cx="60" cy="44" rx="52" ry="35" fill="${c.primaryContainer}"/>
<path d="M44 65C44 65 20 50 20 33.5C20 25.5 26.2 20 33.5 20C38.4 20 42.2 22.8 44 26.5C45.8 22.8 49.6 20 54.5 20C61.8 20 68 25.5 68 33.5C68 50 44 65 44 65Z" fill="${c.primary}" fill-opacity="0.9"/>
<path d="M63 68C63 68 41 54 41 38.5C41 31.2 46.8 26 53.5 26C58 26 61.5 28.5 63 32C64.5 28.5 68 26 72.5 26C79.2 26 85 31.2 85 38.5C85 54 63 68 63 68Z" fill="${c.tertiary}" fill-opacity="0.86"/>
<path d="M77 65C79 52 83 36 86.5 23.5L88.5 16.5C89 14.5 91 13.5 93 13.8L99.5 15.2C101.5 15.7 102.3 17.7 101.2 19.4L98.5 23.2C97.4 24.8 95.3 25.2 93.8 24.4L90.2 39C88.5 47.5 87.5 56.5 87 65Z" fill="${c.onSurface}"/>
<path d="M89.5 14L88.5 8.5M93.5 14.2L94.5 8.8" stroke="${c.onSurface}" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="88.3" cy="7.8" r="1.7" fill="${c.primary}"/>
<circle cx="94.7" cy="8.1" r="1.7" fill="${c.tertiary}"/>
<path d="M87.2 15.5L82.5 14.2C83.2 17 85.4 18.4 87.6 18.2Z" fill="${c.onSurface}"/>
<circle cx="86.5" cy="34" r="2" fill="${c.primaryContainer}"/>
<circle cx="84.5" cy="44" r="2.3" fill="${c.primaryContainer}"/>
<circle cx="83" cy="54" r="2" fill="${c.primaryContainer}"/>
${withText ? `<text x="48" y="47" text-anchor="middle" fill="${c.onPrimary}" font-family="Georgia, 'Times New Roman', serif" font-size="11.5" font-weight="700" letter-spacing="0.04em">CNV</text>` : ''}
</svg>`
}
