import { FormSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function DepartmentsLoading() {
  return (
    <LoadingRegion label="Loading departments…">
      <PageHeaderSkeleton />
      <FormSkeleton fields={3} columns={1} />
      <TableSkeleton rows={4} cols={5} />
    </LoadingRegion>
  )
}
