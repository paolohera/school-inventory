import { FormSkeleton, LoadingRegion, PageHeaderSkeleton, PanelSkeleton } from '@/components/ui/skeleton'

export default function PrintLoading() {
  return (
    <LoadingRegion label="Preparing print form…">
      <PageHeaderSkeleton />
      <FormSkeleton fields={8} />
      <PanelSkeleton height={320} lines={3} />
    </LoadingRegion>
  )
}
