import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { lendItem } from '@/app/(app)/loans/actions'
import type { Equipment, Loan } from '@/lib/types'

export const metadata = { title: 'Borrow' }

export default async function BorrowPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const [{ id }, { error }] = await Promise.all([params, searchParams])
  await requireProfile()
  const supabase = await createClient()

  const { data: item } = await supabase.from('equipment').select('*').eq('id', id).maybeSingle()
  if (!item) notFound()
  const e = item as Equipment
  const { data: open } = await supabase.from('loans').select('*').eq('equipment_id', id).is('returned_at', null).order('borrowed_at')
  const loans = (open ?? []) as Loan[]
  const out = loans.reduce((n, l) => n + l.quantity, 0)
  const available = Math.max(0, e.quantity - out)

  return (
    <>
      <div className="row">
        <div>
          <h1>Lend: {e.name}</h1>
          <p className="sub" style={{ margin: 0 }}>{[e.asset_no && `Asset ${e.asset_no}`, e.description].filter(Boolean).join(' · ')}</p>
        </div>
        <Link className="btn ghost right" href="/equipment">← Back</Link>
      </div>
      <Flash error={error} />

      <div className="grid">
        <div className="card stat"><div className="n">{available}</div><div className="l">Available now ({e.unit})</div></div>
        <div className="card stat"><div className="n">{out}</div><div className="l">Currently on loan</div></div>
        <div className="card stat"><div className="n">{e.quantity}</div><div className="l">Total owned</div></div>
      </div>

      {e.archived ? (
        <p className="flash err">This item is archived and cannot be lent. Restore it first.</p>
      ) : available === 0 ? (
        <p className="flash err">Every unit is currently on loan. Mark a loan as returned first.</p>
      ) : (
        <form action={lendItem} className="card form">
          <h2 className="wide">Who is borrowing it?</h2>
          <input type="hidden" name="equipment_id" value={e.id} />
          <label>Borrower&apos;s name *<input name="borrower" required placeholder="Student or instructor" /></label>
          <label>Quantity<input name="quantity" type="number" min={1} max={available} defaultValue={1} required /></label>
          <label>Due back on<input name="due_date" type="date" /></label>
          <label>Purpose / class<input name="purpose" placeholder="e.g. engine overhaul lab, thesis" /></label>
          <div className="wide inline">
            <button type="submit">Record loan</button>
            <Link className="btn ghost" href="/equipment">Cancel</Link>
          </div>
        </form>
      )}

      {loans.length > 0 && (
        <div className="card scroll">
          <h2>Currently out</h2>
          <table>
            <thead><tr><th>Borrower</th><th>Qty</th><th>Since</th><th>Due</th></tr></thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.id}>
                  <td>{l.borrower}</td><td>{l.quantity}</td>
                  <td>{new Date(l.borrowed_at).toLocaleDateString('en-PH')}</td>
                  <td>{l.due_date ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ marginBottom: 0 }}>Return items from the <Link href="/loans">Borrowing</Link> page.</p>
        </div>
      )}
    </>
  )
}