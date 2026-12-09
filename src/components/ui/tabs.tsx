import Link from 'next/link'

export function Tabs({ items }: { items: { label: string; href: string; active: boolean }[] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={`tab${t.active ? ' active' : ''}`} aria-current={t.active ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </div>
  )
}