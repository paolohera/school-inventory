'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { StateMessage } from '@/components/ui/state-message'

export default function AppSectionError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <StateMessage
      icon="alert"
      tone="danger"
      role="alert"
      title="This page could not be loaded"
      description="Your data has not been changed. Try again, or go back to the dashboard and open the section again."
      actions={
        <>
          <button type="button" onClick={reset}>Try again</button>
          <Link className="btn ghost" href="/dashboard">Back to dashboard</Link>
        </>
      }
    />
  )
}
