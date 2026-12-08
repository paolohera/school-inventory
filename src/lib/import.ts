import { readSheet as readXlsx } from 'read-excel-file/node'
import type { DeptProfile, FieldDef } from './department-profiles'
import { normalizeUnit } from './utils'

export const MAX_ROWS = 2000

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const fmt = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v))

// Other header spellings we accept (compared after removing spaces and punctuation).
const ALIASES: Record<string, string> = {
  nameofitem: 'name', item: 'name', itemname: 'name', devicename: 'name',
  brandmodeldescription: 'description', brandmodel: 'description', modeldescription: 'description', model: 'description',
  qty: 'quantity', quantityonhand: 'quantity', serial: 'serial_no', serialnumber: 'serial_no',
  assetnumber: 'asset_no', assettag: 'asset_no', section: 'category', categorysection: 'category',
  condition: 'status', type: 'item_type', itemtype: 'item_type', devicetype: 'item_type',
  expiry: 'expiry_date', expirationdate: 'expiry_date', reorderat: 'reorder_level',
  warranty: 'warranty_until', warrantyexpiry: 'warranty_until', batch: 'batch_no', lot: 'batch_no', batchlotno: 'batch_no',
  storagelocation: 'storage', pcstationno: 'station', os: 'os', labroom: 'room',
  dateacquired: 'date_acquired', datepurchased: 'date_acquired', datereceived: 'date_acquired',
}

type Cell = string | number | Date | null

function cellValue(v: unknown): Cell {
  if (v == null || v === '') return null
  if (v instanceof Date) return v
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (typeof v === 'number' || typeof v === 'string') return v
  return String(v)
}

// Minimal CSV reader (quotes, CRLF, BOM) that also copes with ; or tab separators from regional Excel settings.
function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const firstLine = src.split(/\r?\n/, 1)[0] ?? ''
  const count = (ch: string) => firstLine.split(ch).length - 1
  const delim = [',', ';', '\t'].reduce((best, d) => (count(d) > count(best) ? d : best), ',')

  const rows: string[][] = []
  let row: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') quoted = false
      else cur += c
    } else if (c === '"') quoted = true
    else if (c === delim) { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(cur); rows.push(row); row = []; cur = ''
    } else cur += c
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row) }
  return rows
}

export async function readSheet(file: File, ext: string): Promise<{ headers: string[]; records: { line: number; cells: Cell[] }[] }> {
  const table: unknown[][] =
    ext === 'csv' ? parseCsv(await file.text()) : ((await readXlsx(Buffer.from(await file.arrayBuffer()))) as unknown[][])

  const rows = table.map((cells, i) => ({ line: i + 1, cells: cells.map(cellValue) }))
  const isEmpty = (cells: Cell[]) => cells.every((c) => c == null || String(c).trim() === '')
  const headerIdx = rows.findIndex((r) => !isEmpty(r.cells))
  if (headerIdx < 0) throw new Error('no rows')
  return {
    headers: rows[headerIdx].cells.map((c) => (c == null ? '' : String(c).trim())),
    records: rows.slice(headerIdx + 1).filter((r) => !isEmpty(r.cells)),
  }
}

function ymd(y: number, m: number, d: number): string | null {
  if (y < 1990 || y > 2100) return null
  const t = new Date(Date.UTC(y, m - 1, d))
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null
  return t.toISOString().slice(0, 10)
}

function toIsoDate(v: unknown): string | null {
  if (v instanceof Date) return ymd(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate())
  if (typeof v === 'number') {
    if (v < 20000 || v > 80000) return null // Excel serial date
    const t = new Date(Math.round((v - 25569) * 86_400_000))
    return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
  }
  const s = String(v).trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return ymd(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})[\\/.-](\d{1,2})[\\/.-](\d{4})$/) // 02/17/2025 (month first, like your forms)
  if (m) return +m[1] > 12 ? ymd(+m[3], +m[2], +m[1]) : ymd(+m[3], +m[1], +m[2])
  const t = Date.parse(s) // e.g. "July 21, 2025"
  if (!Number.isNaN(t)) {
    const d = new Date(t)
    return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate())
  }
  return null
}

function parseField(f: FieldDef, v: unknown): { value: string | number | null; error?: string } {
  if (v == null || (typeof v === 'string' && v.trim() === '')) return { value: null }
  if (f.type === 'number') {
    const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '').trim())
    if (!Number.isFinite(n) || n < 0) return { value: null, error: `${f.label} must be a whole number (got "${fmt(v)}")` }
    return { value: Math.floor(n) }
  }
  if (f.type === 'date') {
    const d = toIsoDate(v)
    return d ? { value: d } : { value: null, error: `${f.label} is not a valid date (got "${fmt(v)}")` }
  }
  const text = fmt(v).trim()
  if (f.type === 'select' && f.options) {
    const hit = f.options.find(([val, label]) => norm(val) === norm(text) || norm(label) === norm(text))
    return hit
      ? { value: hit[0] }
      : { value: null, error: `${f.label} "${text}" is not recognised (use: ${f.options.map((o) => o[1]).join(', ')})` }
  }
  return { value: text }
}

// For old sheets that only have a Remarks column (e.g. "SERVICEABLE", "1 GOOD/1 CONDEMNED").
function inferStatus(remarks: string | null): string {
  const r = (remarks ?? '').toUpperCase()
  const bad = r.includes('CONDEM') || r.includes('CONDENM')
  const good = r.includes('GOOD') || r.includes('SERVICEABLE')
  if (bad && good) return 'partial'
  if (bad) return 'condemned'
  if (r.includes('CALIBRATION')) return 'for_calibration'
  if (r.includes('REPAIR')) return 'for_repair'
  if (r.includes('INSTRUCTIONAL')) return 'instructional'
  if (r.includes('DISPLAY')) return 'display'
  return 'serviceable'
}

export type ParsedRow = { line: number; data: Record<string, unknown> | null; errors: string[] }

export function buildRows(view: DeptProfile, headers: string[], records: { line: number; cells: Cell[] }[]) {
  const byNorm = new Map<string, FieldDef>()
  for (const f of view.fields) {
    byNorm.set(norm(f.name), f)
    byNorm.set(norm(f.label), f)
  }
  for (const [alias, name] of Object.entries(ALIASES)) {
    const f = view.fields.find((x) => x.name === name)
    if (f && !byNorm.has(alias)) byNorm.set(alias, f)
  }
  const used = new Set<string>()
  const colField: (FieldDef | null)[] = headers.map((h) => {
    const f = byNorm.get(norm(h)) ?? null
    if (!f || used.has(f.name)) return null // first matching column wins
    used.add(f.name)
    return f
  })
  const recognized = headers.flatMap((h, i) => (colField[i] ? [{ header: h, field: colField[i]!.label }] : []))
  const ignored = headers.filter((h, i) => h && !colField[i])
  const hasStatusColumn = used.has('status')

  const rows: ParsedRow[] = records.map(({ line, cells }) => {
    const errors: string[] = []
    const data: Record<string, unknown> = {}
    const attrs: Record<string, string> = {}
    colField.forEach((f, i) => {
      if (!f) return
      const { value, error } = parseField(f, cells[i])
      if (error) errors.push(error)
      if (f.store === 'attr') {
        if (value != null) attrs[f.name] = String(value)
      } else data[f.name] = value
    })
    data.attributes = attrs
    if (!data.name) errors.push('Item name is required')
    if (data.quantity == null) data.quantity = 1
    data.unit = normalizeUnit(data.unit as string | null) || 'PCS'
    if (view.fields.some((f) => f.name === 'status')) {
      if (!data.status) data.status = hasStatusColumn ? 'serviceable' : inferStatus((data.remarks as string) ?? null)
    }
    return { line, data: errors.length ? null : data, errors }
  })
  return { rows, recognized, ignored, hasName: used.has('name') }
}