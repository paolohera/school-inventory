'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { str } from '@/lib/utils'

const LABELS: Record<string, string> = { received: 'Stock received.', issued: 'Stock issued.', adjustment: 'Stock count updated.' }

export async function recordStock(formData: FormData) {
  await requireProfile()
  const id = str(formData.get('id'))
  const kind = str(formData.get('kind'))
  const raw = str(formData.get('quantity'))
  const qty = raw === '' ? null : Math.floor(Number(raw))
  const back = `/equipment/${id}/stock`

  const supabase = await createClient()
  const { error } = await supabase.rpc('record_stock_movement', {
    p_equipment: id,
    p_kind: kind,
    p_qty: qty != null && Number.isFinite(qty) ? qty : null,
    p_person: str(formData.get('person')),
    p_reason: str(formData.get('reason')),
  })
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`)

  revalidatePath('/equipment')
  revalidatePath('/dashboard')
  revalidatePath('/stock-log')
  redirect(`${back}?msg=${encodeURIComponent(LABELS[kind] ?? 'Saved.')}`)
}