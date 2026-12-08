import { NextResponse, type NextRequest } from 'next/server'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileFor } from '@/lib/department-profiles'

export async function GET(request: NextRequest) {
  const profile = await requireProfile()
  const deptId = profile.role === 'admin' ? request.nextUrl.searchParams.get('dept') : profile.department_id
  const supabase = await createClient()
  const { data: dept } = deptId
    ? await supabase.from('departments').select('code, name').eq('id', deptId).maybeSingle()
    : { data: null }

  const view = profileFor(dept?.code)
  const headers = view.fields.map((f) => (f.label.includes(',') ? `"${f.label}"` : f.label))
  return new NextResponse('\uFEFF' + headers.join(',') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="import-template-${view.key}.csv"`,
    },
  })
}