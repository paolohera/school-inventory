import Link from 'next/link'

export function Pagination({
  page,
  pages,
  total,
  pageSize,
  count,
  hrefFor,
}: {
  page: number
  pages: number
  total: number
  pageSize: number
  count: number // rows on this page
  hrefFor: (page: number) => string
}) {
  if (total === 0) return null
  const start = (page - 1) * pageSize + 1
  const end = count > 0 ? start + count - 1 : start - 1
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">
        {count > 0
          ? `Showing ${start.toLocaleString('en-US')}–${end.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`
          : 'No rows on this page.'}
      </span>
      {pages > 1 && (
        <div className="page-controls">
          {page > 1 ? (
            <Link className="btn ghost" href={hrefFor(page - 1)} aria-label="Go to previous page">← Previous</Link>
          ) : (
            <span className="btn ghost page-disabled" aria-disabled="true">← Previous</span>
          )}
          <span className="page-indicator" aria-current="page">Page {page} of {pages}</span>
          {page < pages ? (
            <Link className="btn ghost" href={hrefFor(page + 1)} aria-label="Go to next page">Next →</Link>
          ) : (
            <span className="btn ghost page-disabled" aria-disabled="true">Next →</span>
          )}
        </div>
      )}
    </nav>
  )
}
