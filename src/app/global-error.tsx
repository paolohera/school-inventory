'use client'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#F4F5F3', color: '#171717', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <section style={{ width: '100%', maxWidth: 520, background: '#fff', border: '1px solid #EAEAEA', borderRadius: 18, padding: 32, textAlign: 'center', boxShadow: '0 12px 40px rgba(17,18,13,.08)' }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 24 }}>The application could not start</h1>
            <p style={{ margin: '0 0 22px', color: '#6F6F6F', lineHeight: 1.6 }}>
              Reload the page to try again. If the problem continues, contact your administrator.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ height: 40, padding: '0 18px', border: '1px solid #11120D', borderRadius: 10, background: '#11120D', color: '#fff', font: 'inherit', cursor: 'pointer' }}
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  )
}
