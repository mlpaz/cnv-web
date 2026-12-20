import { SkeletonForm, SkeletonPageHeader } from '@/components/ui'

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <SkeletonForm fields={8} />
    </>
  )
}
