import { SkeletonCardGrid, SkeletonPageHeader } from '@/components/ui'

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <SkeletonCardGrid count={2} />
    </>
  )
}
