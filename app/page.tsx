import { Suspense } from 'react'
import HomeHero from '@/components/home/HomeHero'
import SearchFilters from '@/components/home/SearchFilters'
import ResultsList from '@/components/home/ResultsList'
import PointsMapLazy from '@/components/PointsMapLazy'
import type { MapPoint } from '@/components/PointsMap'
import { activityHref } from '@/components/ActivityCard'
import { ButtonLink, EmptyState, Skeleton, SkeletonCardGrid } from '@/components/ui'
import { searchFacilitators, type FacilitatorCardData, type FacilitatorSearch } from '@/db/facilitators/repository'
import { searchActivities, type ActivityCardData } from '@/db/workshops/repository'
import { ACTIVITY_KIND_LABELS } from '@/lib/constants'
import {
  parseSearchFilters,
  parseSearchMode,
  searchQueryOf,
  SEARCH_PAGE_SIZE,
  type RawQuery,
  type SearchMode,
} from '@/lib/searchFilters'

export const dynamic = 'force-dynamic'

function facilitatorPoints(results: FacilitatorCardData[]): MapPoint[] {
  return results
    .filter((f) => f.latitude != null && f.longitude != null)
    .map((f) => ({
      href: `/facilitadores/${f.slug}`,
      title: f.displayName,
      subtitle: [f.city, f.province].filter(Boolean).join(', '),
      lat: f.latitude!,
      lng: f.longitude!,
      variant: 'facilitator' as const,
    }))
}

function activityPoints(results: ActivityCardData[]): MapPoint[] {
  return results
    .filter((a) => a.latitude != null && a.longitude != null)
    .map((a) => ({
      href: activityHref(a),
      title: a.title,
      subtitle: `${ACTIVITY_KIND_LABELS[a.kind]} · ${a.profile.displayName}`,
      lat: a.latitude!,
      lng: a.longitude!,
      variant: a.kind === 'PRACTICA' ? ('practica' as const) : ('taller' as const),
    }))
}

async function Results({
  mode,
  filters,
  query,
}: {
  mode: SearchMode
  filters: FacilitatorSearch
  query: Record<string, string>
}) {
  const isActivities = mode === 'actividades'
  const results = isActivities ? await searchActivities(filters) : await searchFacilitators(filters)
  const points = isActivities
    ? activityPoints(results as ActivityCardData[])
    : facilitatorPoints(results as FacilitatorCardData[])
  const filtered = Boolean(filters.q || filters.province || filters.modality || filters.kind || filters.near)
  const missing = results.length - points.length

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div>
        {results.length === 0 ? (
          <>
            <p className="field-label mb-3" aria-live="polite">
              Sin resultados
            </p>
            <EmptyState
              title={
                isActivities
                  ? filtered
                    ? 'No encontramos talleres ni prácticas con esos filtros'
                    : 'Todavía no hay actividades publicadas'
                  : filtered
                    ? 'No encontramos facilitadores con esos filtros'
                    : 'Todavía no hay facilitadores publicados'
              }
              description={
                filtered
                  ? 'Probá ampliar la distancia, quitar algún filtro o buscar actividades virtuales.'
                  : '¿Facilitás CNV? Sumate a la red y aparecé en este buscador.'
              }
              action={
                filtered ? (
                  <ButtonLink href={isActivities ? '/?ver=actividades' : '/'} variant="secondary">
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
            mode={mode}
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
        <div className="h-[300px] overflow-hidden rounded-[var(--radius-card)] border border-outline-variant bg-surface sm:h-[360px] lg:h-[560px]">
          <PointsMapLazy
            points={points}
            userPosition={filters.near}
            ariaLabel={isActivities ? 'Mapa de actividades' : 'Mapa de facilitadores'}
          />
        </div>
        {missing > 0 && (
          <p className="mt-2 text-sm text-on-surface-variant">
            {isActivities
              ? `${missing} ${missing === 1 ? 'actividad no aparece' : 'actividades no aparecen'} en el mapa (virtuales o sin ubicación).`
              : `${missing} de los resultados no cargaron su ubicación en el mapa.`}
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
  const mode = parseSearchMode(sp)
  const filters = parseSearchFilters(sp)
  const query = searchQueryOf(sp)
  return (
    <>
      <HomeHero>
        <SearchFilters />
      </HomeHero>
      <section id="resultados" className="container-page scroll-mt-4 py-10">
        {/* Se re-monta solo al cambiar modo o filtros; la paginación es interna de ResultsList. */}
        <Suspense key={`${mode}:${JSON.stringify(filters)}`} fallback={<ResultsSkeleton />}>
          <Results mode={mode} filters={filters} query={query} />
        </Suspense>
      </section>
    </>
  )
}
