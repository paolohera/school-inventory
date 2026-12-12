'use client'

import { useEffect, useRef, useState } from 'react'

const format = (n: number) => n.toLocaleString('en-US')
const STORAGE_PREFIX = 'school-inventory:number:'

/**
 * Counts a number from its previous value (kept in sessionStorage per `id`) to the
 * new value. The exact value is always available to assistive technology, and
 * reduced-motion users see it immediately.
 */
export function AnimatedNumber({ value, id, className, duration = 550 }: {
  value: number
  id?: string
  className?: string
  duration?: number
}) {
  const [display, setDisplay] = useState(value)
  const last = useRef(value)

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let from = last.current
    if (id) {
      try {
        const stored = Number(sessionStorage.getItem(STORAGE_PREFIX + id))
        if (Number.isFinite(stored)) from = stored
      } catch {
        /* storage unavailable */
      }
    }

    const store = () => {
      last.current = value
      if (id) {
        try { sessionStorage.setItem(STORAGE_PREFIX + id, String(value)) } catch { /* ignore */ }
      }
    }

    if (reduce || !Number.isFinite(from) || from === value) {
      setDisplay(value)
      store()
      return
    }

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(from + (value - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
      else store()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, id, duration])

  return (
    <>
      <span className={`animated-number${className ? ` ${className}` : ''}`} aria-hidden="true">{format(display)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
