import Link from 'next/link'
import { StateMessage } from '@/components/ui/state-message'

export default function AppNotFound() {
  return (
    <StateMessage
      icon="search"
      title="Record not found"
      description="This record does not exist, or your account does not have access to it. It may also have been archived."
      actions={
        <>
          <Link className="btn" href="/dashboard">Back to dashboard</Link>
          <Link className="btn ghost" href="/equipment">Browse equipment</Link>
        </>
      }
    />
  )
}
