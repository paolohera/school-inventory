import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function StockLogLoading() {
  return (
    <LoadingRegion label="Loading stock log…">
      <PageHeaderSkeleton />
      <TableSkeleton rows={9} cols={7} toolbar />
    </LoadingRegion>
  )
}
