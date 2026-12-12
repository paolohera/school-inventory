'use client'

import { startTransition, useActionState, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Skeleton } from '@/components/ui/skeleton'
import { commitImport, previewImport, type PreviewState } from './actions'

export function ImportForm({
  isAdmin,
  departments,
  defaultDept,
}: {
  isAdmin: boolean
  departments: { id: string; name: string }[]
  defaultDept: string
}) {
  const [preview, previewAction, previewing] = useActionState<PreviewState, FormData>(previewImport, {})
  const [commit, commitAction, committing] = useActionState<{ error?: string }, FormData>(commitImport, {})
  const [dept, setDept] = useState(defaultDept)
  const [sig, setSig] = useState('')
  const [skipDup, setSkipDup] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  // Dispatch by hand instead of <form action=...>: React resets a form after every action,
  // which would clear the chosen file between Preview and Import.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null
    const data = new FormData(e.currentTarget)
    const run = submitter?.dataset.action === 'commit' ? commitAction : previewAction
    startTransition(() => run(data))
  }

  // The Import button only appears while the selected file/department are the ones that were previewed.
  const current = !!preview.sig && preview.sig === sig && preview.deptId === (isAdmin ? dept : preview.deptId)
  const error = commit.error ?? preview.error
  const ready = preview.ready ?? 0
  const duplicates = preview.duplicates ?? 0
  const importCount = skipDup ? ready : ready + duplicates
  const busy = previewing || committing

  return (
    <form ref={formRef} onSubmit={onSubmit} className="card">
      <div className="row">
        {isAdmin && (
          <select name="department_id" value={dept} onChange={(e) => setDept(e.target.value)}>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
        <input
          type="file"
          name="file"
          accept=".xlsx,.csv"
          onChange={(e) => {
            const f = e.target.files?.[0]
            setSig(f ? `${f.name}:${f.size}` : '')
          }}
        />
        <button type="submit" data-action="preview" disabled={busy}>{previewing ? 'Reading…' : 'Preview'}</button>
        <a className="btn ghost" href={`/equipment/import/template?dept=${dept}`}>Download template</a>
      </div>

      {error && <div className="flash err">{error}</div>}

      {previewing && (
        <div className="loading-block" aria-busy="true" style={{ marginTop: 12 }}>
          <span className="sr-only">Reading spreadsheet…</span>
          <Skeleton width="38%" height={14} />
          <div className="grid" style={{ marginBottom: 0 }}>
            {[0, 1, 2].map((i) => <Skeleton key={i} height={78} radius={12} />)}
          </div>
        </div>
      )}

      {current && !preview.error && (
        <>
          <div className="grid" style={{ marginTop: 8 }}>
            <div className="card stat"><div className="n"><AnimatedNumber value={ready} /></div><div className="l">New items ready</div></div>
            <div className="card stat"><div className="n"><AnimatedNumber value={duplicates} /></div><div className="l">Already exist</div></div>
            <div className="card stat"><div className="n" style={{ color: preview.invalid ? 'var(--bad)' : undefined }}><AnimatedNumber value={preview.invalid ?? 0} /></div><div className="l">Rows with errors</div></div>
          </div>

          <p><strong>Columns used:</strong> {preview.recognized?.map((r) => (r.header === r.field ? r.header : `${r.header} → ${r.field}`)).join(', ')}</p>
          {!!preview.ignored?.length && <p className="muted">Ignored columns: {preview.ignored.join(', ')}</p>}

          {!!preview.sample?.length && (
            <>
              <p><strong>First rows:</strong></p>
              <ul>{preview.sample.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </>
          )}

          {!!preview.problems?.length && (
            <div className="flash err">
              <strong>Rows with errors (these will be skipped):</strong>
              <ul>{preview.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
              {(preview.invalid ?? 0) > preview.problems.length && <div>…and {(preview.invalid ?? 0) - preview.problems.length} more.</div>}
            </div>
          )}

          {importCount === 0 && (
            <p className="muted">
              {duplicates > 0
                ? 'Every valid row in this file already exists. Untick the box below to add them again anyway.'
                : 'There are no valid rows to import. Fix the errors above and preview again.'}
            </p>
          )}

          <div className="row">
            <label className="inline muted">
              <input type="checkbox" name="skip_duplicates" checked={skipDup} onChange={(e) => setSkipDup(e.target.checked)} />
              Skip items that already exist (same name, description and serial no.)
            </label>
            <button type="button" disabled={busy || importCount === 0} onClick={() => setConfirmOpen(true)}>
              {committing ? 'Importing…' : `Import ${importCount} item${importCount === 1 ? '' : 's'}`}
            </button>
            <ConfirmDialog
              open={confirmOpen}
              title={`Import ${importCount} item${importCount === 1 ? '' : 's'}?`}
              message="The items are added to the department in one step."
              details={[
                { label: 'Department', value: departments.find((d) => d.id === (preview.deptId ?? dept))?.name ?? '—' },
                { label: 'Items to import', value: String(importCount) },
                { label: 'Already exist', value: skipDup ? `${duplicates} (will be skipped)` : `${duplicates} (will be added again)` },
                { label: 'Rows with errors', value: `${preview.invalid ?? 0} (will be skipped)` },
              ]}
              confirmLabel="Import"
              onConfirm={() => {
                setConfirmOpen(false)
                const f = formRef.current
                if (f) startTransition(() => commitAction(new FormData(f)))
              }}
              onCancel={() => setConfirmOpen(false)}
            />
          </div>
        </>
      )}
    </form>
  )
}