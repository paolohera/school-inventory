import { NextResponse, type NextRequest } from 'next/server'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { applyAlert } from '@/lib/alerts'

const esc = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET(request: NextRequest) {
  const profile = await requireProfile()
  const sp = request.nextUrl.searchParams
  const supabase = await createClient()

  let query = supabase
    .from('equipment')
    .select('*, department:departments(name)')
    .eq('archived', sp.get('archived') === '1')
  const q = (sp.get('q') ?? '').replace(/[,()%*]/g, ' ').trim()
  if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,serial_no.ilike.%${q}%,asset_no.ilike.%${q}%`)
  if (sp.get('status')) query = query.eq('status', sp.get('status')!)
  if (profile.role === 'admin' && sp.get('dept')) query = query.eq('department_id', sp.get('dept')!)
  query = applyAlert(query, sp.get('alert'))

  const { data } = await query.order('category', { nullsFirst: false }).order('name').limit(10000)

  const head = [
    'Department', 'Type', 'Category', 'Asset No.', 'Name', 'Description', 'Serial No.', 'Qty', 'Unit', 'Reorder Level',
    'Building', 'Room', 'Date Acquired', 'Expiry Date', 'Warranty Until', 'Condition', 'Details', 'Remarks',
  ]
  const lines = [head.join(',')]
  for (const r of (data ?? []) as Record<string, any>[]) {
    const details = Object.entries(r.attributes ?? {}).map(([k, v]) => `${k}: ${v}`).join('; ')
    lines.push(
      [r.department?.name, r.item_type, r.category, r.asset_no, r.name, r.description, r.serial_no, r.quantity, r.unit, r.reorder_level,
        r.building, r.room, r.date_acquired, r.expiry_date, r.warranty_until, r.status, details, r.remarks].map(esc).join(','),
    )
  }
  return new NextResponse('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="inventory-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  })
}