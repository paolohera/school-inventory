'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { orNull, str } from '@/lib/utils'

function refresh() {
  revalidatePath('/loans')
  revalidatePath('/equipment')
  revalidatePath('/dashboard')
}

export async function lendItem(formData: FormData) {
  await requireProfile()
  const id = str(formData.get('equipment_id'))
  const qty = Math.floor(Number(str(formData.get('quantity'))))
  const supabase = await createClient()
  const { error } = await supabase.rpc('lend_equipment', {
    p_equipment: id,
    p_borrower: str(formData.get('borrower')),
    p_qty: Number.isFinite(qty) ? qty : null,
    p_due: orNull(formData.get('due_date')),
    p_purpose: str(formData.get('purpose')),
  })
  if (error) redirect(`/equipment/${id}/borrow?error=${encodeURIComponent(error.message)}`)
  refresh()
  redirect(`/loans?msg=${encodeURIComponent('Loan recorded.')}`)
}

export async function returnLoan(formData: FormData) {
  await requireProfile()
  const back = str(formData.get('back'))
  const base = back.startsWith('/loans') ? back : '/loans'
  const sep = base.includes('?') ? '&' : '?'
  const supabase = await createClient()
  const { error } = await supabase.rpc('return_loan', {
    p_loan: Number(str(formData.get('id'))),
    p_condition: str(formData.get('condition')),
    p_notes: str(formData.get('notes')),
  })
  if (error) redirect(`${base}${sep}error=${encodeURIComponent(error.message)}`)
  refresh()
  redirect(`${base}${sep}msg=${encodeURIComponent('Marked as returned.')}`)
}