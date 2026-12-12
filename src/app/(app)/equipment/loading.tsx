import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function EquipmentLoading() {
  return (
    <LoadingRegion label="Loading equipment…">
      <PageHeaderSkeleton />
      <TableSkeleton rows={9} cols={6} toolbar />
    </LoadingRegion>
  )
}
