export function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (error) return <div className="flash err">{error}</div>
  if (msg) return <div className="flash">{msg}</div>
  return null
}
