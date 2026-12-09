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
  return (
    <div className="pagination">
      <span className="muted">Showing {start.toLocaleString('en-US')}–{(start + count - 1).toLocaleString('en-US')} of {total.toLocaleString('en-US')}</span>
      {pages > 1 && (
        <div className="inline">
          {page > 1 && <Link className="btn ghost" href={hrefFor(page - 1)}>← Previous</Link>}
          <span className="page-indicator">Page {page} of {pages}</span>
          {page < pages && <Link className="btn ghost" href={hrefFor(page + 1)}>Next →</Link>}
        </div>
      )}
    </div>
  )
}