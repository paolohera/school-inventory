import type { ReactNode } from 'react'

/** White rounded card around a data table; scrolls sideways on small screens. */
export function TableCard({ children }: { children: ReactNode }) {
  return (
    <div className="card table-card">
      <div className="scroll">{children}</div>
    </div>
  )
}