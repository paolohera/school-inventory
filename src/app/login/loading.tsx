import { LoadingRegion, Skeleton } from '@/components/ui/skeleton'

export default function LoginLoading() {
  return (
    <LoadingRegion label="Loading sign-in page…">
      <main className="auth">
        <section className="auth-aside" aria-hidden="true">
          <div style={{ width: '70%' }}>
            <Skeleton width="85%" height={54} />
            <Skeleton width="100%" height={13} style={{ marginTop: 24 }} />
            <Skeleton width="82%" height={13} style={{ marginTop: 9 }} />
          </div>
        </section>
        <section className="auth-main">
          <div className="auth-card" aria-hidden="true">
            <Skeleton width={110} height={12} />
            <Skeleton width="60%" height={42} style={{ marginTop: 16 }} />
            <Skeleton width="80%" height={13} style={{ marginTop: 12 }} />
            <div style={{ display: 'grid', gap: 16, marginTop: 30 }}>
              <Skeleton width="100%" height={46} radius={10} />
              <Skeleton width="100%" height={46} radius={10} />
              <Skeleton width="100%" height={46} radius={10} />
            </div>
          </div>
        </section>
      </main>
    </LoadingRegion>
  )
}
