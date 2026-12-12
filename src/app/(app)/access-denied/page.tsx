import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { StateMessage } from '@/components/ui/state-message'

export const metadata = { title: 'Access restricted' }

export default async function AccessDeniedPage() {
  const profile = await requireProfile()

  return (
    <StateMessage
      icon="shield"
      tone="warning"
      role="alert"
      title="Access restricted"
      description={`Your account (${profile.email ?? profile.full_name}) is signed in, but it does not have permission to open this section. Ask an administrator if you need access.`}
      actions={
        <>
          <Link className="btn" href="/dashboard">Back to dashboard</Link>
          <Link className="btn ghost" href="/equipment">Go to equipment</Link>
        </>
      }
    />
  )
}
