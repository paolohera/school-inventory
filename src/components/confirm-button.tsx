'use client'

export function ConfirmButton({
  message,
  children,
  formAction,
  className,
  form,
}: {
  message: string
  children: React.ReactNode
  formAction?: (formData: FormData) => void | Promise<void>
  className?: string
  form?: string
}) {
  return (
    <button
      type="submit"
      className={className}
      form={form}
      formAction={formAction}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault()
      }}
    >
      {children}
    </button>
  )
}
