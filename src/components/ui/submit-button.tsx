'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

/** Submit button that disables itself while saving, so a double click cannot save twice. */
export function SubmitButton({ children, pendingText = 'Saving…', className }: { children: ReactNode; pendingText?: string; className?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingText : children}
    </button>
  )
}