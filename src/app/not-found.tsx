import Link from 'next/link'
import { StateMessage } from '@/components/ui/state-message'

export default function NotFound() {
  return (
    <StateMessage
      icon="search"
      title="Page not found"
      description="The page or record you asked for does not exist, or it may have been moved."
      actions={
        <>
          <Link className="btn" href="/dashboard">Back to dashboard</Link>
          <Link className="btn ghost" href="/equipment">Browse equipment</Link>
        </>
      }
    />
  )
}
