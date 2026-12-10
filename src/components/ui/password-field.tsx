'use client'

import { useState } from 'react'
import { Icon } from './icon'

export function PasswordField({
  name,
  placeholder,
  required,
  minLength,
  autoComplete,
  id,
  form,
  className,
}: {
  name: string
  placeholder?: string
  required?: boolean
  minLength?: number
  autoComplete?: string
  id?: string
  form?: string
  className?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className={`password-field${className ? ` ${className}` : ''}`}>
      <input
        id={id}
        form={form}
        name={name}
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
      />
      <button type="button" className="toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'}>
        <Icon name={show ? 'eye-off' : 'eye'} size={17} />
      </button>
    </div>
  )
}