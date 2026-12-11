import { requireProfile } from '@/lib/auth'
import { signOut } from '@/app/login/actions'
import { profileFor } from '@/lib/department-profiles'
import { AppShell, type NavGroup } from '@/components/ui/app-shell'
import type { IconName } from '@/components/ui/icon'

const EQUIPMENT_ICON: Record<string, IconName> = { aircraft: 'wrench', clinic: 'package', computer: 'monitor' }

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile()
  const isAdmin = profile.role === 'admin'
  const view = profileFor(profile.department?.code)
  const hasDept = !!profile.department_id
  const equipmentLabel = isAdmin ? 'Equipment' : view.navLabel

  // Same destinations and the same visibility rules as before; only the grouping is new.
  const groups: NavGroup[] = [
    { label: 'Discover', items: [{ label: 'Dashboard', href: '/dashboard', icon: 'grid' }] },
    { label: 'Inventory', items: [{ label: equipmentLabel, href: '/equipment', icon: isAdmin ? 'package' : EQUIPMENT_ICON[view.key], exclude: ['/equipment/import', '/equipment/print', '/equipment/export'] }] },
  ]
  const transactions: NavGroup['items'] = []
  if (isAdmin || (hasDept && view.features.loans)) transactions.push({ label: 'Borrowing', href: '/loans', icon: 'repeat' })
  if (isAdmin || (hasDept && view.features.stock)) transactions.push({ label: 'Stock log', href: '/stock-log', icon: 'clipboard' })
  if (transactions.length) groups.push({ label: 'Transactions', items: transactions })
  if (isAdmin || hasDept) {
    groups.push({
      label: 'Data',
      items: [
        { label: 'Import', href: '/equipment/import', icon: 'upload', ctx: 'dept' },
        { label: 'Print form', href: '/equipment/print', icon: 'printer', ctx: 'dept' },
        { label: 'Export CSV', href: '/equipment/export', icon: 'download', ctx: 'filters', plain: true },
      ],
    })
  }
  if (isAdmin) {
    groups.push({
      label: 'Admin',
      items: [
        { label: 'Users', href: '/admin/users', icon: 'users' },
        { label: 'Departments', href: '/admin/departments', icon: 'building' },
      ],
    })
  }

  return (
    <AppShell
      groups={groups}
      equipmentLabel={equipmentLabel}
      signOutAction={signOut}
      user={{
        name: profile.full_name || profile.email || 'User',
        roleLabel: isAdmin ? 'Administrator' : `Staff · ${profile.department?.name ?? 'No department'}`,
      }}
    >
      {children}
    </AppShell>
  )
}