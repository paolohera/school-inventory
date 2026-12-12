import { FormSkeleton, LoadingRegion, PageHeaderSkeleton, Skeleton } from '@/components/ui/skeleton'

export default function EditEquipmentLoading() {
  return (
    <LoadingRegion label="Loading item details…">
      <PageHeaderSkeleton />
      <FormSkeleton fields={10} />
      <div className="card inline">
        <Skeleton width={128} height={40} radius={10} />
        <Skeleton width={152} height={40} radius={10} />
      </div>
    </LoadingRegion>
  )
}
