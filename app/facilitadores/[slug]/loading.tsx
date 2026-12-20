import { Skeleton, SkeletonCard, SkeletonPage } from '@/components/ui'

export default function Loading() {
  return (
    <SkeletonPage>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-8">
          <div className="flex items-center gap-5">
            <Skeleton className="h-32 w-32 rounded-full" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-5 w-full max-w-md" />
            </div>
          </div>
          <Skeleton className="h-48" />
          <SkeletonCard />
        </div>
        <Skeleton className="h-56" />
      </div>
    </SkeletonPage>
  )
}
