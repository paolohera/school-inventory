'use client'

import { useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog, type ConfirmDetail } from './confirm-dialog'
import { fieldText } from '@/components/confirm-button'

export type WatchedField = {
  field: string
  label: string
  original: string // value the field had when the page loaded
  labels?: Record<string, string> // friendlier names, e.g. { Yes: 'Active', No: 'Deactivated' }
  secret?: boolean // never show the value (passwords)
}
export type ChangeNote = { field: string; equals?: string; text: string }

/**
 * A Save button for edit forms. Harmless edits (like a name) save straight away.
 * If a sensitive field changed, it shows exactly what will change and asks first.
 */
export function ChangeConfirmButton({
  watch,
  sensitive,
  notes,
  title,
  confirmLabel = 'Save changes',
  tone = 'primary',
  form: formId,
  className,
  children,
}: {
  watch: WatchedField[]
  sensitive: string[]
  notes?: ChangeNote[]
  title: string
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  form?: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [rows, setRows] = useState<ConfirmDetail[]>([])
  const [shownNotes, setShownNotes] = useState<string[]>([])

  const current = (form: HTMLFormElement, w: WatchedField) => {
    const el = form.elements.namedItem(w.field)
    if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.checked ? 'Yes' : 'No'
    return ((el as HTMLInputElement | HTMLSelectElement | null)?.value ?? '').trim()
  }
  const pretty = (form: HTMLFormElement, w: WatchedField, value: string) => {
    if (w.labels?.[value]) return w.labels[value]
    const el = form.elements.namedItem(w.field)
    if (el instanceof HTMLSelectElement) return Array.from(el.options).find((o) => o.value === value)?.text || '—'
    return value || '—'
  }

  const click = (e: React.MouseEvent) => {
    const btn = ref.current
    const form = btn?.form
    if (!btn || !form) return
    e.preventDefault()
    if (!form.checkValidity()) {
      form.reportValidity()
      return
    }
    const changed = watch.filter((w) => current(form, w) !== w.original)
    if (!changed.some((w) => sensitive.includes(w.field))) {
      setBusy(true)
      form.requestSubmit(btn) // nothing risky changed
      return
    }
    setRows(
      changed.map((w) => ({
        label: w.label,
        value: w.secret ? 'New password will be set' : `${pretty(form, w, w.original)} → ${pretty(form, w, current(form, w))}`,
      })),
    )
    setShownNotes(
      (notes ?? [])
        .filter((n) => changed.some((w) => w.field === n.field && (n.equals === undefined || current(form, w) === n.equals)))
        .map((n) => n.text),
    )
    setOpen(true)
  }
  const confirm = () => {
    setOpen(false)
    setBusy(true)
    const btn = ref.current
    btn?.form?.requestSubmit(btn)
  }

  return (
    <>
      <button ref={ref} type="submit" form={formId} className={className} onClick={click} disabled={busy} aria-busy={busy}>
        {busy ? 'Saving…' : children}
      </button>
      <ConfirmDialog
        open={open}
        title={title}
        details={rows}
        notes={shownNotes}
        confirmLabel={confirmLabel}
        tone={tone}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}