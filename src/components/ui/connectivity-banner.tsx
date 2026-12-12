'use client'

import { useEffect, useState } from 'react'
import { Icon } from './icon'

export function ConnectivityBanner() {
  const [online, setOnline] = useState<boolean | null>(null)
  const [reconnected, setReconnected] = useState(false)

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    const onOffline = () => {
      setReconnected(false)
      setOnline(false)
    }
    const onOnline = () => {
      setOnline(true)
      setReconnected(true)
    }

    update()
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    if (!reconnected) return
    const timer = window.setTimeout(() => setReconnected(false), 4000)
    return () => window.clearTimeout(timer)
  }, [reconnected])

  if (online !== false && !reconnected) return null

  const offline = online === false
  return (
    <div
      className={`connectivity-banner${offline ? ' offline' : ' restored'}`}
      role="status"
      aria-live="polite"
    >
      <span className="connectivity-icon" aria-hidden="true">
        <Icon name={offline ? 'alert' : 'check'} size={17} />
      </span>
      <span>
        {offline
          ? 'You are offline. You can still read this page, but saving changes will fail until the connection returns.'
          : 'Back online — you can save changes again.'}
      </span>
    </div>
  )
}
