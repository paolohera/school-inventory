import { FormSkeleton, KpiSkeletonGrid, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function StockLoading() {
  return (
    <LoadingRegion label="Loading stock details…">
      <PageHeaderSkeleton />
      <KpiSkeletonGrid count={3} />
      <FormSkeleton fields={4} />
      <TableSkeleton rows={5} cols={7} />
    </LoadingRegion>
  )
}
