import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function LoansLoading() {
  return (
    <LoadingRegion label="Loading borrowing records…">
      <PageHeaderSkeleton />
      <TableSkeleton rows={8} cols={6} toolbar />
    </LoadingRegion>
  )
}
