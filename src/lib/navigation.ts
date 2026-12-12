/** Only allow same-origin, app-internal paths (prevents open redirects after sign-in). */
export function safeInternalPath(value: string | null | undefined, fallback = '/dashboard'): string {
  const path = (value ?? '').trim()
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return fallback
  if (/[\u0000-\u001F\u007F]/.test(path)) return fallback
  // Signing in again should never bounce straight back to the sign-in screen.
  if (path === '/login' || path.startsWith('/login?') || path.startsWith('/login/')) return fallback
  return path
}
