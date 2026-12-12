import { Icon } from '@/components/ui/icon'

export function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (!msg && !error) return null
  const isError = !!error
  return (
    <div
      className={`flash flash-enter${isError ? ' err' : ''}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <span className="flash-icon" aria-hidden="true">
        <Icon name={isError ? 'alert' : 'check'} size={18} />
      </span>
      <span>{error ?? msg}</span>
    </div>
  )
}
