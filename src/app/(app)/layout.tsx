import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { signOut } from '@/app/login/actions'
import { profileFor } from '@/lib/department-profiles'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile()
  const isAdmin = profile.role === 'admin'
  const equipmentLabel = isAdmin ? 'Equipment' : profileFor(profile.department?.code).navLabel

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">School Inventory</div>
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/equipment">{equipmentLabel}</Link>
        {isAdmin && (
          <>
            <div className="sect">Admin</div>
            <Link href="/admin/users">Users</Link>
            <Link href="/admin/departments">Departments</Link>
          </>
        )}
        <div className="who">
          <div>{profile.full_name || profile.email}</div>
          <div>{isAdmin ? 'Administrator' : `Staff · ${profile.department?.name ?? 'No department'}`}</div>
          <form action={signOut} style={{ marginTop: 10 }}>
            <button type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  )
}