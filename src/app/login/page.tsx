import { redirect } from 'next/navigation'
import { getCurrentProfile } from '@/lib/auth'
import { signIn } from './actions'
import { Flash } from '@/components/flash'

export const metadata = { title: 'Sign in' }

const ERRORS: Record<string, string> = {
  invalid: 'Invalid email or password.',
  inactive: 'This account is deactivated. Please contact the administrator.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const profile = await getCurrentProfile()
  if (profile?.active) redirect('/dashboard')

  return (
    <main className="login">
      <form action={signIn} className="card">
        <div>
          <h1>School Inventory</h1>
          <p className="sub">Sign in to continue</p>
        </div>
        <Flash error={error ? (ERRORS[error] ?? 'Could not sign in.') : undefined} />
        <input name="email" type="email" placeholder="Email" required autoComplete="username" />
        <input name="password" type="password" placeholder="Password" required autoComplete="current-password" />
        <button type="submit">Sign in</button>
      </form>
    </main>
  )
}
