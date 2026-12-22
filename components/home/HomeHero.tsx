import { HeartHandshake } from 'lucide-react'

export default function HomeHero({ children }: { children: React.ReactNode }) {
  return (
    <section className="hero-bg border-b border-outline-variant">
      <div className="container-page py-12 sm:py-16">
        <span className="kicker mb-3">
          <HeartHandshake size={15} aria-hidden /> Comunidad abierta en toda la Argentina
        </span>
        <h1 className="max-w-[22ch] text-[clamp(2.1rem,1.35rem+3.2vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.02em]">
          Encontrá quién facilita <em className="font-medium text-primary">Comunicación Noviolenta</em> cerca tuyo
        </h1>
        <p className="page-lede mb-8">
          Buscá facilitadores o talleres y prácticas por nombre, ciudad o enfoque, o dejá que te mostremos lo más cercano a
          tu ubicación.
        </p>
        {children}
      </div>
    </section>
  )
}
