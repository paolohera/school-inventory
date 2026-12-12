'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { safeInternalPath } from '@/lib/navigation'
import { str } from '@/lib/utils'

export type SignInState = { error?: string }

const isNetworkError = (error: { name?: string; message?: string } | null) =>
  !!error && (error.name === 'AuthRetryableFetchError' || /fetch|network|timed? ?out/i.test(error.message ?? ''))

// Returns an error code instead of redirecting, so the form can show it without losing what was typed.
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = str(formData.get('email'))
  const password = str(formData.get('password'))
  const next = safeInternalPath(str(formData.get('next')))
  if (!email || !password) return { error: 'missing' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: isNetworkError(error) ? 'network' : 'invalid' }
  if (!data.user) return { error: 'invalid' }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('active')
    .eq('id', data.user.id)
    .single()
  if (profileError) {
    await supabase.auth.signOut()
    return { error: 'network' }
  }
  if (!profile?.active) {
    await supabase.auth.signOut()
    return { error: 'inactive' }
  }
  redirect(next)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login?reason=signed-out')
}
