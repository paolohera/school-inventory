'use client'

import { useEffect, useId, useRef } from 'react'
import { Icon } from './icon'

export type ConfirmDetail = { label: string; value: string }

/**
 * Accessible confirmation modal built on the native <dialog> element:
 * focus is trapped, Esc cancels, and clicking the dimmed backdrop cancels.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  details,
  notes,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message?: string
  details?: ConfirmDetail[]
  notes?: string[]
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault() // Esc: let React state close it
        onCancel()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onCancel() // click on the backdrop
      }}
    >
      <div className="confirm-body">
        <div className={`confirm-icon${tone === 'danger' ? ' danger' : ''}`}>
          <Icon name={tone === 'danger' ? 'alert' : 'check'} size={22} />
        </div>
        <h2 id={titleId}>{title}</h2>
        {message && <p className="confirm-message">{message}</p>}
        {!!details?.length && (
          <dl className="confirm-details">
            {details.map((d) => (
              <div key={d.label}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {!!notes?.length && (
          <ul className="confirm-notes">
            {notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
      </div>
      <div className="confirm-actions">
        {/* For destructive actions the safe button gets the initial focus. */}
        <button type="button" className="ghost" onClick={onCancel} disabled={busy} autoFocus={tone === 'danger'}>
          {cancelLabel}
        </button>
        <button type="button" className={tone === 'danger' ? 'danger-solid' : undefined} onClick={onConfirm} disabled={busy} autoFocus={tone !== 'danger'}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}