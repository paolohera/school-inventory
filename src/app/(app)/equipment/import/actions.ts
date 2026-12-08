'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileFor } from '@/lib/department-profiles'
import { MAX_ROWS, buildRows, readSheet } from '@/lib/import'
import { str } from '@/lib/utils'

export type PreviewState = {
  error?: string
  sig?: string
  deptId?: string
  total?: number
  ready?: number
  duplicates?: number
  invalid?: number
  recognized?: { header: string; field: string }[]
  ignored?: string[]
  problems?: string[]
  sample?: string[]
}

const key = (n: unknown, d: unknown, s: unknown) => [n, d, s].map((x) => String(x ?? '').trim().toLowerCase()).join('|')

async function load(formData: FormData) {
  const profile = await requireProfile()
  const deptId = profile.role === 'admin' ? str(formData.get('department_id')) : profile.department_id
  if (!deptId) return { error: 'Choose a department.' } as const

  const supabase = await createClient()
  const { data: dept } = await supabase.from('departments').select('id, name, code').eq('id', deptId).single()
  if (!dept) return { error: 'Department not found.' } as const

  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose an .xlsx or .csv file first.' } as const
  const ext = file.name.toLowerCase().split('.').pop() ?? ''
  if (ext !== 'xlsx' && ext !== 'csv') {
    return { error: 'Only .xlsx and .csv files are supported. For an old .xls file, open it in Excel and save as .xlsx.' } as const
  }

  let sheet
  try {
    sheet = await readSheet(file, ext)
  } catch {
    return { error: 'Could not read that file. Make sure it is a valid Excel or CSV file with a header row.' } as const
  }
  if (sheet.records.length === 0) return { error: 'The file has a header row but no items below it.' } as const
  if (sheet.records.length > MAX_ROWS) return { error: `Too many rows (${sheet.records.length}). Import at most ${MAX_ROWS} at a time.` } as const

  const view = profileFor(dept.code)
  const built = buildRows(view, sheet.headers, sheet.records)
  if (!built.hasName) {
    return { error: `No item name column found. Your columns: ${sheet.headers.filter(Boolean).join(', ')}. Download the template to see the expected headers.` } as const
  }

  const { data: existing } = await supabase
    .from('equipment')
    .select('name, description, serial_no')
    .eq('department_id', deptId)
    .limit(10000)
  const have = new Set((existing ?? []).map((e) => key(e.name, e.description, e.serial_no)))
  const rows = built.rows.map((r) => ({
    ...r,
    dup: r.data ? have.has(key(r.data.name, r.data.description, r.data.serial_no)) : false,
  }))
  return { ok: true as const, dept, file, built, rows }
}

export async function previewImport(_prev: PreviewState, formData: FormData): Promise<PreviewState> {
  const res = await load(formData)
  if ('error' in res) return { error: res.error }
  const { dept, file, built, rows } = res

  const invalid = rows.filter((r) => !r.data)
  const duplicates = rows.filter((r) => r.dup)
  const ready = rows.filter((r) => r.data && !r.dup)
  return {
    sig: `${file.name}:${file.size}`,
    deptId: dept.id,
    total: rows.length,
    ready: ready.length,
    duplicates: duplicates.length,
    invalid: invalid.length,
    recognized: built.recognized,
    ignored: built.ignored,
    problems: invalid.slice(0, 15).map((r) => `Row ${r.line}: ${r.errors.join('; ')}`),
    sample: ready.slice(0, 5).map((r) =>
      [r.data!.name, r.data!.description, `${r.data!.quantity} ${r.data!.unit}`].filter(Boolean).join(' — '),
    ),
  }
}

export async function commitImport(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const res = await load(formData)
  if ('error' in res) return { error: res.error }
  const { dept, rows } = res

  const skipDuplicates = formData.get('skip_duplicates') === 'on'
  const importable = rows.filter((r) => r.data && !(skipDuplicates && r.dup))
  if (importable.length === 0) return { error: 'Nothing to import: every row has an error or already exists.' }

  const supabase = await createClient()
  const { data: count, error } = await supabase.rpc('import_equipment', {
    p_department: dept.id,
    p_rows: importable.map((r) => r.data),
  })
  if (error) return { error: error.message }

  const skipped = rows.length - importable.length
  revalidatePath('/equipment')
  revalidatePath('/dashboard')
  const msg = `Imported ${count} item${count === 1 ? '' : 's'} into ${dept.name}.${skipped ? ` Skipped ${skipped}.` : ''}`
  redirect(`/equipment?dept=${dept.id}&msg=${encodeURIComponent(msg)}`)
}