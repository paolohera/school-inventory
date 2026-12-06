'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { str } from '@/lib/utils'

export async function signIn(formData: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: str(formData.get('email')),
    password: str(formData.get('password')),
  })
  if (error || !data.user) redirect('/login?error=invalid')

  const { data: profile } = await supabase.from('profiles').select('active').eq('id', data.user.id).single()
  if (!profile?.active) {
    await supabase.auth.signOut()
    redirect('/login?error=inactive')
  }
  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
