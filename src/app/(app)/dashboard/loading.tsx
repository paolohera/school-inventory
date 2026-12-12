import { KpiSkeletonGrid, LoadingRegion, PageHeaderSkeleton, PanelSkeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading dashboard…">
      <PageHeaderSkeleton />
      <KpiSkeletonGrid count={5} />
      <div className="dash-grid">
        <PanelSkeleton height={180} />
        <PanelSkeleton height={180} />
      </div>
      <div className="dash-grid">
        <PanelSkeleton height={150} />
        <PanelSkeleton height={150} />
      </div>
    </LoadingRegion>
  )
}
