import Link from 'next/link'

/**
 * These are navigation links (each tab is a real URL), so they use navigation
 * semantics rather than ARIA tablist/tab roles.
 */
export function Tabs({ items, label = 'Views' }: { items: { label: string; href: string; active: boolean }[]; label?: string }) {
  return (
    <nav className="tabs" aria-label={label}>
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={`tab${t.active ? ' active' : ''}`} aria-current={t.active ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
