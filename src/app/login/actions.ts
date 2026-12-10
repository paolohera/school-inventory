'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { str } from '@/lib/utils'

export type SignInState = { error?: string }

// Returns an error code instead of redirecting, so the form can show it without losing what was typed.
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = str(formData.get('email'))
  const password = str(formData.get('password'))
  if (!email || !password) return { error: 'missing' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { error: 'invalid' }

  const { data: profile } = await supabase.from('profiles').select('active').eq('id', data.user.id).single()
  if (!profile?.active) {
    await supabase.auth.signOut()
    return { error: 'inactive' }
  }
  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}