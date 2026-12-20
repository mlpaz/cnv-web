'use client'

import dynamic from 'next/dynamic'
import { Skeleton } from '@/components/ui'

// Leaflet usa `window`: se carga solo en el navegador.
const FacilitatorMapLazy = dynamic(() => import('./FacilitatorMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-full min-h-[320px] w-full rounded-none" />,
})

export default FacilitatorMapLazy
