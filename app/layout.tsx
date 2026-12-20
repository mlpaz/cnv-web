import type { Metadata, Viewport } from 'next'
import { Geist_Mono, Literata, Nunito_Sans } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import AuthSessionProvider from '@/components/AuthSessionProvider'
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/constants'

const literata = Literata({ subsets: ['latin'], variable: '--font-literata', display: 'swap' })
const nunito = Nunito_Sans({ subsets: ['latin'], variable: '--font-nunito', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'),
  title: { default: `${SITE_NAME} — Comunicación Noviolenta`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'es_AR' },
}

export const viewport: Viewport = {
  themeColor: '#1b4d89',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${literata.variable} ${nunito.variable} ${geistMono.variable}`}>
      <body>
        <AuthSessionProvider>
          <a
            href="#contenido"
            className="absolute -left-[9999px] top-2 z-[2000] rounded-xl bg-primary px-4 py-2 font-bold text-on-primary focus:left-4"
          >
            Saltar al contenido principal
          </a>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main id="contenido" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>
        </AuthSessionProvider>
      </body>
    </html>
  )
}
