import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { statusLabel } from '@/lib/constants'
import { lendItem } from '@/app/(app)/loans/actions'
import type { Equipment, Loan } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'
import { ValidatedForm } from '@/components/ui/validated-form'
import { AnimatedNumber } from '@/components/ui/animated-number'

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
  const unfit = ['condemned', 'for_repair', 'for_calibration'].includes(e.status)
  const today = new Date().toLocaleDateString('en-CA')

  return (
    <>
      <PageHeader
        title={`Lend: ${e.name}`}
        description={[e.asset_no && `Asset ${e.asset_no}`, e.description].filter(Boolean).join(' · ') || undefined}
        actions={<Link className="btn ghost" href="/equipment">← Back</Link>}
      />
      <Flash error={error} />

      <div className="grid">
        <div className="card stat"><div className="n"><AnimatedNumber value={available} id={`borrow-available-${e.id}`} /></div><div className="l">Available now ({e.unit})</div></div>
        <div className="card stat"><div className="n"><AnimatedNumber value={out} id={`borrow-out-${e.id}`} /></div><div className="l">Currently on loan</div></div>
        <div className="card stat"><div className="n"><AnimatedNumber value={e.quantity} id={`borrow-total-${e.id}`} /></div><div className="l">Total owned</div></div>
      </div>

      {e.archived ? (
        <p className="flash err">This item is archived and cannot be lent. Restore it first.</p>
      ) : unfit ? (
        <p className="flash err">This item is marked “{statusLabel(e.status)}” and cannot be lent. Update its condition first.</p>
      ) : available === 0 ? (
        <p className="flash err">Every unit is currently on loan. Mark a loan as returned first.</p>
      ) : (
        <ValidatedForm
          action={lendItem}
          className="card form"
          draftKey={`/equipment/${e.id}/borrow`}
          restoreDraft={!!error}
        >
          <h2 className="wide">Who is borrowing it?</h2>
          <input type="hidden" name="equipment_id" value={e.id} />
          <label>Borrower&apos;s name *<input name="borrower" required placeholder="Student or instructor" /></label>
          <label>Quantity<input name="quantity" type="number" min={1} max={available} defaultValue={1} required /></label>
          <label>Due back on<input name="due_date" type="date" min={today} /></label>
          <label>Purpose / class<input name="purpose" placeholder="e.g. engine overhaul lab, thesis" /></label>
          <div className="wide inline">
            <ConfirmButton
              title="Record this loan?"
              message="Please check the details before saving."
              details={[
                { label: 'Equipment', value: e.name },
                { label: 'Borrower', value: '{borrower}' },
                { label: 'Quantity', value: `{quantity} ${e.unit}` },
                { label: 'Due back', value: '{due_date}' },
                { label: 'Purpose', value: '{purpose}' },
              ]}
              confirmLabel="Record loan"
            >
              Record loan
            </ConfirmButton>
            <Link className="btn ghost" href="/equipment">Cancel</Link>
          </div>
        </ValidatedForm>
      )}

      {loans.length > 0 && (
        <div className="card scroll">
          <h2>Currently out</h2>
          <table>
            <caption className="sr-only">Open loans for {e.name}</caption>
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