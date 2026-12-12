'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from './icon'
import { ConfirmDialog } from './confirm-dialog'

export type NavItem = {
  label: string
  href: string
  icon: IconName
  /** carry the Equipment page's current department ('dept') or search filters ('filters') into this link */
  ctx?: 'dept' | 'filters'
  plain?: boolean // a normal <a> (file downloads must not be prefetched or client-routed)
  exclude?: string[] // paths that belong to another menu item, so this one is not highlighted there
}
export type NavGroup = { label: string; items: NavItem[] }

function crumbsFor(pathname: string, equipmentLabel: string): string[] {
  const p = pathname.replace(/\/$/, '')
  if (p.startsWith('/dashboard')) return ['Discover', 'Dashboard']
  if (p.startsWith('/loans')) return ['Transactions', 'Borrowing']
  if (p.startsWith('/stock-log')) return ['Transactions', 'Stock log']
  if (p.startsWith('/admin/users')) return ['Admin', 'Users']
  if (p.startsWith('/admin/departments')) return ['Admin', 'Departments']
  if (p.startsWith('/equipment')) {
    const rest = p.slice('/equipment'.length).split('/').filter(Boolean)
    let tail: string[] = []
    if (rest[0] === 'new') tail = ['Add item']
    else if (rest[0] === 'import') tail = ['Import']
    else if (rest[0] === 'print') tail = ['Print form']
    else if (rest[0] === 'export') tail = []
    else if (rest[1] === 'stock') tail = ['Stock']
    else if (rest[1] === 'borrow') tail = ['Borrow']
    else if (rest[0]) tail = ['Edit item']
    return ['Inventory', equipmentLabel, ...tail]
  }
  return []
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'

export function AppShell({
  groups,
  user,
  equipmentLabel,
  signOutAction,
  children,
}: {
  groups: NavGroup[]
  user: { name: string; roleLabel: string }
  equipmentLabel: string
  signOutAction: () => Promise<void>
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false) // mobile drawer
  const [collapsed, setCollapsed] = useState(false) // desktop icon-only sidebar
  const [confirmOut, setConfirmOut] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const signOutRef = useRef<HTMLFormElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('sidebar-collapsed') === '1')
    } catch {
      /* storage unavailable: keep default */
    }
  }, [])
  useEffect(() => {
    setOpen(false) // close the drawer after navigating
  }, [pathname])

  // The drawer is only a modal on small screens; on desktop the sidebar is permanent.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Mobile drawer: lock the page, move focus inside, trap Tab, and close on Escape.
  useEffect(() => {
    if (!open) return
    const sidebar = sidebarRef.current
    if (!sidebar) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusables = () =>
      Array.from(
        sidebar.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null)
    focusables()[0]?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      menuButtonRef.current?.focus()
    }
  }, [open])

  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem('sidebar-collapsed', next ? '1' : '0')
    } catch {
      /* ignore */
    }
  }
  const isActive = (item: NavItem) =>
    !item.plain &&
    (pathname === item.href || pathname.startsWith(item.href + '/')) &&
    !(item.exclude ?? []).some((p) => pathname === p || pathname.startsWith(p + '/'))
  // On the Equipment list, Import / Print follow the department you are viewing and Export follows your filters.
  const hrefFor = (item: NavItem) => {
    if (!item.ctx || pathname !== '/equipment') return item.href
    const keep = item.ctx === 'dept' ? ['dept'] : ['q', 'status', 'dept', 'alert', 'archived']
    const u = new URLSearchParams()
    for (const k of keep) {
      const v = searchParams.get(k)
      if (v) u.set(k, v)
    }
    const qs = u.toString()
    return qs ? `${item.href}?${qs}` : item.href
  }
  const crumbs = crumbsFor(pathname, equipmentLabel)
  const initials = initialsOf(user.name)

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className={`app${collapsed ? ' collapsed' : ''}`}>
      <aside
        ref={sidebarRef}
        id="app-sidebar"
        className={`app-sidebar${open ? ' open' : ''}`}
        aria-label="Main navigation"
        aria-modal={isMobile && open ? true : undefined}
        role={isMobile && open ? 'dialog' : undefined}
        inert={isMobile && !open}
      >
        <div className="brand">
          <span className="logo-mark"><Icon name="package" size={20} /></span>
          <div className="brand-text">
            <div className="brand-name">School Inventory</div>
            <div className="brand-sub">Management System</div>
          </div>
          <button
            type="button"
            className="icon-btn collapse-btn"
            onClick={toggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name="chevron-left" size={16} />
          </button>
        </div>

        <nav className="nav">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="nav-group-label">{g.label}</div>
              {g.items.map((item) => {
                const active = isActive(item)
                const inner = (
                  <>
                    <span className="chip"><Icon name={item.icon} size={17} /></span>
                    <span className="nav-label">{item.label}</span>
                  </>
                )
                const cls = `nav-link${active ? ' active' : ''}`
                return item.plain ? (
                  <a key={item.href} href={hrefFor(item)} className={cls} title={item.label}>{inner}</a>
                ) : (
                  <Link key={item.href} href={hrefFor(item)} className={cls} aria-current={active ? 'page' : undefined} title={item.label}>
                    {inner}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="user-card">
          <span className="avatar">{initials}</span>
          <div className="user-text">
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.roleLabel}</div>
          </div>
          <form ref={signOutRef} action={signOutAction}>
            <button type="button" className="icon-btn" aria-label="Sign out" title="Sign out" onClick={() => setConfirmOut(true)}>
              <Icon name="logout" size={16} />
            </button>
          </form>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmOut}
        title="Sign out?"
        message={`You are signed in as ${user.name}. You will need to sign in again to continue.`}
        confirmLabel="Sign out"
        onConfirm={() => {
          setConfirmOut(false)
          signOutRef.current?.requestSubmit()
        }}
        onCancel={() => setConfirmOut(false)}
      />

      <div className={`app-scrim${open ? ' show' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <div className="app-main">
        <header className="app-topbar">
          <button
            ref={menuButtonRef}
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="app-sidebar"
          >
            <Icon name="menu" size={20} />
          </button>

          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={`${c}-${i}`} className="crumb-wrap">
                {i > 0 && <span className="sep">›</span>}
                <span className={i === crumbs.length - 1 ? 'current' : 'parent'}>{c}</span>
              </span>
            ))}
          </nav>

          <div className="topbar-right">
            {/* Uses the existing Equipment search (?q=), so it needs no extra backend. */}
            <form action="/equipment" method="get" role="search" className="search">
              <Icon name="search" size={17} className="icon" />
              <input name="q" type="search" placeholder="Search inventory…" aria-label="Search inventory" />
            </form>
            <div className="user-chip">
              <span className="avatar">{initials}</span>
              <div className="user-text">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.roleLabel}</div>
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="app-content" tabIndex={-1}>{children}</main>
      </div>
      </div>
    </>
  )
}