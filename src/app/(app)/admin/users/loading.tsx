import { FormSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function UsersLoading() {
  return (
    <LoadingRegion label="Loading users…">
      <PageHeaderSkeleton />
      <FormSkeleton fields={5} />
      <TableSkeleton rows={5} cols={6} />
    </LoadingRegion>
  )
}
