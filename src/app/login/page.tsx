import { redirect } from 'next/navigation'
import { getCurrentProfile } from '@/lib/auth'
import { safeInternalPath } from '@/lib/navigation'
import { LoginForm } from './login-form'

export const metadata = { title: 'Sign in' }

const POINTS: string[] = [
  'Tools, equipment and supplies tracked per department',
  'Borrowing, returns and stock movements in one place',
  'Printable inventory forms and spreadsheet import',
]

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reason?: string; next?: string }>
}) {
  const { error, reason, next } = await searchParams
  const nextPath = safeInternalPath(next)
  const profile = await getCurrentProfile()
  if (profile?.active) redirect(nextPath)

  return (
    <main className="auth">
      <section className="auth-aside" aria-hidden="false">
        <div className="auth-hero">
          <p className="auth-title-text">
            School Inventory
            <span className="auth-title-sub">Management System</span>
          </p>
          <div className="auth-rule" />
          <h2>Every tool, supply and device accounted for.</h2>
          <p>Sign in with the account your administrator gave you to manage your department&apos;s inventory.</p>
          <ul className="auth-points">
            {POINTS.map((text, i) => (
              <li key={text}>
                <span className="num">{String(i + 1).padStart(2, '0')}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-foot">Authorized school staff only</div>
      </section>

      <section className="auth-main">
        <div className="auth-card">
          <p className="auth-brand-mobile">
            School Inventory <span>Management System</span>
          </p>
          <div className="auth-eyebrow">Sign in</div>
          <h1>Welcome back</h1>
          <p className="sub">Sign in to your account to continue.</p>
          <LoginForm initialError={error} reason={reason} nextPath={nextPath} />
          <p className="auth-help">Forgot your password? Ask your administrator to reset it for you.</p>
        </div>
      </section>
    </main>
  )
}
