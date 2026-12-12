'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { ConfirmDialog, type ConfirmDetail } from '@/components/ui/confirm-dialog'

/** Text the user currently has in a form field (select shows its label, checkbox Yes/No). */
export function fieldText(form: HTMLFormElement | null | undefined, name: string): string {
  const el = form?.elements.namedItem(name)
  if (!el) return ''
  if (el instanceof RadioNodeList) return el.value
  if (el instanceof HTMLSelectElement) return el.selectedOptions[0]?.text ?? ''
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.checked ? 'Yes' : 'No'
  return (el as HTMLInputElement).value.trim() || '—'
}

// "{borrower}" placeholders are replaced with what is typed in the form at click time.
const fill = (template: string, form: HTMLFormElement | null | undefined) =>
  template.replace(/\{(\w+)\}/g, (_, name: string) => fieldText(form, name))

/**
 * A submit button that asks for confirmation first. It validates the form,
 * shows a summary of what is about to happen, and only submits after "Confirm".
 * Disables itself while the action runs, which also prevents double submits.
 */
export function ConfirmButton({
  title,
  message,
  details,
  notes,
  confirmLabel = 'Confirm',
  tone = 'primary',
  formAction,
  form,
  className,
  children,
}: {
  title: string
  message?: string
  details?: ConfirmDetail[]
  notes?: string[]
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  formAction?: (formData: FormData) => void | Promise<void>
  form?: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [view, setView] = useState<{ message?: string; details?: ConfirmDetail[] }>({})
  const { pending } = useFormStatus()
  const busy = pending || submitting

  const ask = (e: React.MouseEvent) => {
    e.preventDefault()
    const f = ref.current?.form
    if (f && !f.checkValidity()) {
      f.reportValidity() // let the browser point at the missing field
      return
    }
    setView({
      message: message ? fill(message, f) : undefined,
      details: details?.map((d) => ({ label: d.label, value: fill(d.value, f) })),
    })
    setOpen(true)
  }
  const confirm = () => {
    setOpen(false)
    setSubmitting(true)
    const btn = ref.current
    btn?.form?.requestSubmit(btn)
  }

  return (
    <>
      <button ref={ref} type="submit" className={className} formAction={formAction} form={form} onClick={ask} disabled={busy} aria-busy={busy}>
        {busy ? 'Working…' : children}
      </button>
      <ConfirmDialog
        open={open}
        title={title}
        message={view.message}
        details={view.details}
        notes={notes}
        confirmLabel={confirmLabel}
        tone={tone}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}