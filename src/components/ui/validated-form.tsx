'use client'

import { useEffect, useRef, type FormHTMLAttributes, type ReactNode } from 'react'

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
type DraftValue = string | boolean

const isField = (target: EventTarget | null): target is Field =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement

function fieldName(el: Field) {
  return el.name || el.id || 'field'
}

function friendlyMessage(el: Field): string {
  const v = el.validity
  if (v.valueMissing) return 'This field is required.'
  if (v.typeMismatch && el instanceof HTMLInputElement && el.type === 'email') return 'Enter a valid email address.'
  if (v.typeMismatch && el instanceof HTMLInputElement && el.type === 'url') return 'Enter a valid web address.'
  if (v.tooShort && 'minLength' in el) return `Use at least ${el.minLength} characters.`
  if (v.tooLong && 'maxLength' in el) return `Use at most ${el.maxLength} characters.`
  if (v.rangeUnderflow && 'min' in el) return `Enter ${el.min} or more.`
  if (v.rangeOverflow && 'max' in el) return `Enter ${el.max} or less.`
  if (v.stepMismatch) return 'Enter a valid number.'
  if (v.badInput) return 'Enter a valid number.'
  if (v.patternMismatch) return 'Use the requested format.'
  return el.validationMessage || 'Please check this field.'
}

function errorId(el: Field) {
  const safe = fieldName(el).replace(/[^a-zA-Z0-9_-]/g, '-')
  return `${el.form?.id || 'form'}-${safe}-error`
}

function showError(el: Field) {
  const id = errorId(el)
  let node = document.getElementById(id)
  if (!node) {
    node = document.createElement('span')
    node.className = 'field-error-inline'
    node.id = id
    node.setAttribute('role', 'alert')
    // A password field is a flex wrapper; put the message after the wrapper, not inside it.
    const anchor = el.parentElement?.classList.contains('password-field') ? el.parentElement : el
    anchor.insertAdjacentElement('afterend', node)
  }
  node.textContent = friendlyMessage(el)
  el.setAttribute('aria-invalid', 'true')
  const existing = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
  if (!existing.includes(id)) el.setAttribute('aria-describedby', [...existing, id].join(' '))
}

function clearError(el: Field) {
  const id = errorId(el)
  document.getElementById(id)?.remove()
  el.removeAttribute('aria-invalid')
  const remaining = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== id)
  if (remaining.length) el.setAttribute('aria-describedby', remaining.join(' '))
  else el.removeAttribute('aria-describedby')
}

/* ── Draft preservation ───────────────────────────────────────────────
   Only used on pages that opt in. Passwords and files are never stored. */
function saveDraft(form: HTMLFormElement, key: string) {
  const values: Record<string, DraftValue> = {}
  for (const el of Array.from(form.elements)) {
    if (!isField(el) || !el.name) continue
    if (el instanceof HTMLInputElement && ['file', 'password', 'hidden'].includes(el.type)) continue
    if (el instanceof HTMLInputElement && el.type === 'checkbox') values[el.name] = el.checked
    else values[el.name] = el.value
  }
  sessionStorage.setItem(key, JSON.stringify(values))
}

function restoreDraft(form: HTMLFormElement, key: string) {
  const raw = sessionStorage.getItem(key)
  if (!raw) return
  const values = JSON.parse(raw) as Record<string, DraftValue>
  for (const el of Array.from(form.elements)) {
    if (!isField(el) || !el.name || !(el.name in values)) continue
    if (el instanceof HTMLInputElement && ['file', 'password', 'hidden'].includes(el.type)) continue
    const value = values[el.name]
    if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = value === true
    else if (typeof value === 'string') el.value = value
  }
}

/**
 * Keeps browser constraint validation, but mirrors each invalid field's message
 * beside that field and wires it with aria-invalid/aria-describedby.
 *
 * `draftKey` + `restoreDraft` let a form recover typed values after a failed
 * server action that redirects back to the same page.
 */
export function ValidatedForm({
  children,
  onInvalid,
  onInput,
  onSubmit,
  draftKey,
  restoreDraft: shouldRestore = false,
  ...props
}: FormHTMLAttributes<HTMLFormElement> & {
  children: ReactNode
  draftKey?: string
  restoreDraft?: boolean
}) {
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const form = ref.current
    if (!draftKey || !form) return
    try {
      if (shouldRestore) restoreDraft(form, draftKey)
      else sessionStorage.removeItem(draftKey)
    } catch {
      /* storage unavailable */
    }
    const save = () => {
      try {
        saveDraft(form, draftKey)
      } catch {
        /* storage unavailable */
      }
    }
    form.addEventListener('input', save)
    form.addEventListener('change', save)
    return () => {
      form.removeEventListener('input', save)
      form.removeEventListener('change', save)
    }
  }, [draftKey, shouldRestore])

  return (
    <form
      {...props}
      ref={ref}
      onInvalid={(event) => {
        onInvalid?.(event)
        if (!event.defaultPrevented && isField(event.target)) showError(event.target)
      }}
      onInput={(event) => {
        onInput?.(event)
        if (!isField(event.target)) return
        if (event.target.validity.valid) clearError(event.target)
        else if (event.target.getAttribute('aria-invalid') === 'true') showError(event.target)
      }}
      onSubmit={(event) => {
        onSubmit?.(event)
        if (event.defaultPrevented) return
        ref.current?.querySelectorAll<Field>('[aria-invalid="true"]').forEach(clearError)
      }}
    >
      {children}
    </form>
  )
}
