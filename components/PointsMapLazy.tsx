'use client'

import dynamic from 'next/dynamic'
import { Skeleton } from '@/components/ui'

// Leaflet usa `window`: se carga solo en el navegador.
const PointsMapLazy = dynamic(() => import('./PointsMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-full min-h-[280px] w-full rounded-none" />,
})

export default PointsMapLazy
