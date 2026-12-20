'use client'

import dynamic from 'next/dynamic'
import { Skeleton } from '@/components/ui'

const LocationPickerLazy = dynamic(() => import('./LocationPicker'), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
})

export default LocationPickerLazy
