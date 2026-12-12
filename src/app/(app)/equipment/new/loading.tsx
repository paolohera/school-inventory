import { FormSkeleton, LoadingRegion, PageHeaderSkeleton } from '@/components/ui/skeleton'

export default function NewEquipmentLoading() {
  return (
    <LoadingRegion label="Loading item form…">
      <PageHeaderSkeleton />
      <FormSkeleton fields={10} />
    </LoadingRegion>
  )
}
