import { FormSkeleton, KpiSkeletonGrid, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function BorrowLoading() {
  return (
    <LoadingRegion label="Loading borrowing details…">
      <PageHeaderSkeleton />
      <KpiSkeletonGrid count={3} />
      <FormSkeleton fields={4} />
      <TableSkeleton rows={4} cols={4} />
    </LoadingRegion>
  )
}
