import { FormSkeleton, LoadingRegion, PageHeaderSkeleton } from '@/components/ui/skeleton'

export default function ImportLoading() {
  return (
    <LoadingRegion label="Loading import page…">
      <PageHeaderSkeleton />
      <div className="card">
        <div style={{ display: 'grid', gap: 10 }}>
          <div className="skeleton" style={{ width: '72%', height: 12 }} aria-hidden="true" />
          <div className="skeleton" style={{ width: '64%', height: 12 }} aria-hidden="true" />
          <div className="skeleton" style={{ width: '58%', height: 12 }} aria-hidden="true" />
        </div>
      </div>
      <FormSkeleton fields={3} columns={1} />
    </LoadingRegion>
  )
}
