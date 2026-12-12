import { KpiSkeletonGrid, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <LoadingRegion>
      <PageHeaderSkeleton />
      <KpiSkeletonGrid />
      <TableSkeleton rows={7} cols={5} />
    </LoadingRegion>
  )
}
