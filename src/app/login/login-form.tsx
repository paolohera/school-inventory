'use client'

import { useActionState, useState } from 'react'
import { PasswordField } from '@/components/ui/password-field'
import { Icon } from '@/components/ui/icon'
import { ValidatedForm } from '@/components/ui/validated-form'
import { signIn, type SignInState } from './actions'

const ERRORS: Record<string, string> = {
  invalid: 'The email or password is incorrect. Please try again.',
  inactive: 'This account has been deactivated. Please contact your administrator.',
  missing: 'Enter your email and password.',
  network: 'We could not reach the sign-in service. Check your connection and try again.',
}

const NOTICES: Record<string, string> = {
  expired: 'Your session expired. Sign in again to continue where you left off.',
  'signed-out': 'You have signed out. Sign in again to continue.',
  network: 'We could not reach the sign-in service. Check your connection and try again.',
}

export function LoginForm({
  initialError,
  reason,
  nextPath = '/dashboard',
}: {
  initialError?: string
  reason?: string
  nextPath?: string
}) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: initialError })
  const [email, setEmail] = useState('') // kept in state so a failed attempt does not clear it
  const message = state.error ? (ERRORS[state.error] ?? 'Could not sign in. Please try again.') : undefined
  const notice = !message && reason ? NOTICES[reason] : undefined

  return (
    <ValidatedForm action={action} className="auth-form">
      <input type="hidden" name="next" value={nextPath} />
      {message && (
        <div className="auth-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{message}</span>
        </div>
      )}
      {notice && (
        <div className="auth-notice" role="status">
          <Icon name="clock" size={18} />
          <span>{notice}</span>
        </div>
      )}
      <label>
        Email address
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@school.edu"
          autoComplete="username"
          autoFocus
          required
        />
      </label>
      <label>
        Password
        <PasswordField name="password" placeholder="Enter your password" autoComplete="current-password" required />
      </label>
      <button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </ValidatedForm>
  )
}
