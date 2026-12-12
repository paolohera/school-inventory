'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { StateMessage } from '@/components/ui/state-message'

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <StateMessage
      icon="alert"
      tone="danger"
      role="alert"
      title="Something went wrong"
      description="We could not load this page. This is usually temporary; try again or return to the dashboard."
      actions={
        <>
          <button type="button" onClick={reset}>Try again</button>
          <Link className="btn ghost" href="/dashboard">Back to dashboard</Link>
        </>
      }
    />
  )
}
