import { cx } from './cx'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-xl bg-surface-container', className)} />
}

export function SkeletonPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Cargando">
      {children}
    </div>
  )
}

export function SkeletonPageHeader() {
  return (
    <div className="mb-8 space-y-3">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-9 w-2/3 max-w-md" />
      <Skeleton className="h-5 w-full max-w-xl" />
    </div>
  )
}

export function SkeletonField({ className }: { className?: string }) {
  return (
    <div className={cx('space-y-2', className)}>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-[46px] w-full" />
    </div>
  )
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cx('card space-y-3', className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-14 w-14 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  )
}

export function SkeletonCardGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}

export function SkeletonForm({ fields = 5 }: { fields?: number }) {
  return (
    <div className="card space-y-5">
      {Array.from({ length: fields }).map((_, i) => (
        <SkeletonField key={i} />
      ))}
      <Skeleton className="h-11 w-40 rounded-full" />
    </div>
  )
}
