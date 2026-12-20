import { Suspense } from 'react'
import HomeHero from '@/components/home/HomeHero'
import SearchFilters from '@/components/home/SearchFilters'
import ResultsList from '@/components/home/ResultsList'
import FacilitatorMapLazy from '@/components/FacilitatorMapLazy'
import type { MapPoint } from '@/components/FacilitatorMap'
import { ButtonLink, EmptyState, Skeleton, SkeletonCardGrid } from '@/components/ui'
import { searchFacilitators } from '@/db/facilitators/repository'
import { parseSearchFilters, searchQueryOf, SEARCH_PAGE_SIZE, type RawQuery } from '@/lib/searchFilters'
import type { FacilitatorSearch } from '@/db/facilitators/repository'

export const dynamic = 'force-dynamic'



/** Lee y valida los filtros de la URL (lo que no es válido se ignora). */

async function Results({ filters, query }: { filters: FacilitatorSearch; query: Record<string, string> }) {
  const results = await searchFacilitators(filters)
  const points: MapPoint[] = results
    .filter((f) => f.latitude != null && f.longitude != null)
    .map((f) => ({
      slug: f.slug,
      name: f.displayName,
      place: [f.city, f.province].filter(Boolean).join(', '),
      lat: f.latitude!,
      lng: f.longitude!,
    }))
  const filtered = Boolean(filters.q || filters.province || filters.modality || filters.kind || filters.near)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div>
        {results.length === 0 ? (
          <>
            <p className="field-label mb-3" aria-live="polite">
              Sin resultados
            </p>
          <EmptyState
            title={filtered ? 'No encontramos facilitadores con esos filtros' : 'Todavía no hay facilitadores publicados'}
            description={
              filtered
                ? 'Probá ampliar la distancia, quitar algún filtro o buscar talleres virtuales.'
                : '¿Facilitás CNV? Sumate a la red y aparecé en este buscador.'
            }
            action={
              filtered ? (
                <ButtonLink href="/" variant="secondary">
                  Limpiar filtros
                </ButtonLink>
              ) : (
                <ButtonLink href="/sumate">Sumate como facilitador/a</ButtonLink>
              )
            }
          />
          </>
        ) : (
          <ResultsList
            // Solo la 1.ª página viaja con la home; las demás se piden en segundo plano.
            initialItems={results.slice(0, SEARCH_PAGE_SIZE)}
            total={results.length}
            pageSize={SEARCH_PAGE_SIZE}
            query={query}
            filtered={filtered}
          />
        )}
      </div>
      {/* Mobile: el mapa va primero (order-first). Desktop: a la derecha, centrado y fijo (no sigue el scroll). */}
      <div className="order-first lg:order-none lg:self-center">
        <div className="h-[300px] overflow-hidden sm:h-[360px] rounded-[var(--radius-card)] border border-outline-variant bg-surface lg:h-[560px]">
          <FacilitatorMapLazy points={points} userPosition={filters.near} />
        </div>
        {points.length < results.length && (
          <p className="mt-2 text-sm text-on-surface-variant">
            {results.length - points.length} de los resultados no cargaron su ubicación en el mapa.
          </p>
        )}
      </div>
    </div>
  )
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div>
        <Skeleton className="mb-3 h-4 w-40" />
        <SkeletonCardGrid count={4} />
      </div>
      <Skeleton className="order-first h-[300px] sm:h-[360px] lg:order-none lg:h-[560px]" />
    </div>
  )
}

export default async function HomePage({ searchParams }: { searchParams: Promise<RawQuery> }) {
  const sp = await searchParams
  const filters = parseSearchFilters(sp)
  const query = searchQueryOf(sp)
  return (
    <>
      <HomeHero>
        <SearchFilters />
      </HomeHero>
      <section id="resultados" className="container-page scroll-mt-4 py-10">
        {/* Se re-monta solo al cambiar filtros; la paginación es interna de ResultsList. */}
        <Suspense key={JSON.stringify(filters)} fallback={<ResultsSkeleton />}>
          <Results filters={filters} query={query} />
        </Suspense>
      </section>
    </>
  )
}
