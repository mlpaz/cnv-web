import { SkeletonCardGrid, SkeletonPage, SkeletonPageHeader } from '@/components/ui'

export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonPageHeader />
      <SkeletonCardGrid count={4} />
    </SkeletonPage>
  )
}
