'use client'

import { useActionState, useState } from 'react'
import { PasswordField } from '@/components/ui/password-field'
import { Icon } from '@/components/ui/icon'
import { signIn, type SignInState } from './actions'

const ERRORS: Record<string, string> = {
  invalid: 'The email or password is incorrect. Please try again.',
  inactive: 'This account has been deactivated. Please contact your administrator.',
  missing: 'Enter your email and password.',
}

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: initialError })
  const [email, setEmail] = useState('') // kept in state so a failed attempt does not clear it
  const message = state.error ? (ERRORS[state.error] ?? 'Could not sign in. Please try again.') : undefined

  return (
    <form action={action} className="auth-form">
      {message && (
        <div className="auth-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{message}</span>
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
    </form>
  )
}