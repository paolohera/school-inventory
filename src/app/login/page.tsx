import { redirect } from 'next/navigation'
import { getCurrentProfile } from '@/lib/auth'
import { Icon, type IconName } from '@/components/ui/icon'
import { LoginForm } from './login-form'

export const metadata = { title: 'Sign in' }

const POINTS: { icon: IconName; text: string }[] = [
  { icon: 'package', text: 'Tools, equipment and supplies tracked per department' },
  { icon: 'repeat', text: 'Borrowing, returns and stock movements in one place' },
  { icon: 'clipboard', text: 'Printable inventory forms and spreadsheet import' },
]

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const profile = await getCurrentProfile()
  if (profile?.active) redirect('/dashboard')

  return (
    <main className="auth">
      <section className="auth-aside" aria-hidden="false">
        <div className="auth-brand">
          <span className="logo-mark"><Icon name="package" size={20} /></span>
          <div>
            <div className="brand-name">School Inventory</div>
            <div className="brand-sub">Management System</div>
          </div>
        </div>

        <div className="auth-hero">
          <h2>Every tool, supply and device accounted for.</h2>
          <p>Sign in with the account your administrator gave you to manage your department&apos;s inventory.</p>
          <ul className="auth-points">
            {POINTS.map((p) => (
              <li key={p.text}>
                <span className="chip"><Icon name={p.icon} size={16} /></span>
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-foot">Authorized school staff only</div>
      </section>

      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-brand-mobile">
            <span className="logo-mark"><Icon name="package" size={20} /></span>
            <span className="brand-name" style={{ color: 'var(--text)' }}>School Inventory</span>
          </div>
          <h1>Welcome back</h1>
          <p className="sub">Sign in to your account to continue.</p>
          <LoginForm initialError={error} />
          <p className="auth-help">Forgot your password? Ask your administrator to reset it for you.</p>
        </div>
      </section>
    </main>
  )
}