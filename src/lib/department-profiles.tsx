import type { ReactNode } from 'react'
import { STATUSES, statusLabel } from './constants'
import { SOON_DAYS, daysUntil } from './alerts'
import type { Equipment } from './types'

export type FieldDef = {
  name: string
  label: string
  store: 'column' | 'attr' // real DB column, or stored inside equipment.attributes (jsonb)
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea'
  options?: ReadonlyArray<readonly [string, string]>
  required?: boolean
  wide?: boolean
  placeholder?: string
  defaultValue?: string
}
export type ColumnDef = { label: string; render: (e: Equipment) => ReactNode }
export type DeptProfile = {
  key: 'aircraft' | 'clinic' | 'computer'
  navLabel: string
  itemWord: string
  fields: FieldDef[]
  columns: ColumnDef[]
  alerts: { value: string; label: string }[]
  features: { stock: boolean; loans: boolean } // stock = receive/issue log, loans = borrow/return
}

const opts = (...v: string[]) => v.map((x) => [x, x] as const)
const attr = (e: Equipment, k: string) => e.attributes?.[k] ?? ''

function DateBadge({ date, expiredLabel }: { date: string | null; expiredLabel: string }) {
  const d = daysUntil(date)
  if (d == null) return <span className="muted">—</span>
  return (
    <>
      {date}{' '}
      {d < 0 ? <span className="badge badge-condemned">{expiredLabel}</span>
        : d <= SOON_DAYS ? <span className="badge badge-for_repair">in {d}d</span> : null}
    </>
  )
}
function StockBadge({ e }: { e: Equipment }) {
  if (e.quantity === 0) return <span className="badge badge-condemned">Out of stock</span>
  if (e.is_low_stock) return <span className="badge badge-for_repair">Low stock</span>
  return <span className="badge badge-serviceable">OK</span>
}
const nameDesc = (e: Equipment) => (
  <>
    <strong>{e.name}</strong>
    {e.description && <div className="muted">{e.description}</div>}
  </>
)
const qty = (e: Equipment) => `${e.quantity} ${e.unit}${e.on_loan ? ` · ${e.on_loan} out` : ''}`
const cond = (e: Equipment) => <span className={`badge badge-${e.status}`}>{statusLabel(e.status)}</span>

const commonEnd: FieldDef[] = [
  { name: 'remarks', label: 'Remarks', store: 'column', type: 'textarea', wide: true },
]

const AIRCRAFT: DeptProfile = {
  key: 'aircraft',
  navLabel: 'Tools & Equipment',
  itemWord: 'tool',
  fields: [
    { name: 'name', label: 'Item name', store: 'column', required: true },
    { name: 'asset_no', label: 'Asset no.', store: 'column' },
    { name: 'description', label: 'Brand / model / description', store: 'column' },
    { name: 'serial_no', label: 'Serial no.', store: 'column' },
    { name: 'quantity', label: 'Quantity', store: 'column', type: 'number', defaultValue: '1' },
    { name: 'unit', label: 'Unit', store: 'column', defaultValue: 'PCS' },
    { name: 'category', label: 'Category / section', store: 'column' },
    { name: 'building', label: 'Building', store: 'column' },
    { name: 'room', label: 'Room', store: 'column' },
    { name: 'date_acquired', label: 'Date acquired', store: 'column', type: 'date' },
    { name: 'status', label: 'Condition', store: 'column', type: 'select', options: STATUSES, defaultValue: 'serviceable' },
    ...commonEnd,
  ],
  columns: [
    { label: 'Asset', render: (e) => e.asset_no },
    { label: 'Item', render: (e) => <strong>{e.name}</strong> },
    { label: 'Description', render: (e) => e.description },
    { label: 'Qty', render: qty },
    { label: 'Category', render: (e) => e.category },
    { label: 'Condition', render: cond },
  ],
  alerts: [{ value: 'attention', label: 'Needs attention' }],
  features: { stock: false, loans: true },
}

const CLINIC: DeptProfile = {
  key: 'clinic',
  navLabel: 'Medical Supplies',
  itemWord: 'supply',
  fields: [
    { name: 'name', label: 'Item name', store: 'column', required: true, placeholder: 'e.g. Paracetamol 500 mg' },
    { name: 'item_type', label: 'Type', store: 'column', type: 'select', options: opts('Medicine', 'Medical supply', 'Medical equipment', 'First aid') },
    { name: 'description', label: 'Generic name / brand / strength', store: 'column' },
    { name: 'batch_no', label: 'Batch / lot no.', store: 'attr' },
    { name: 'quantity', label: 'Quantity on hand', store: 'column', type: 'number', defaultValue: '1' },
    { name: 'unit', label: 'Unit', store: 'column', defaultValue: 'PCS', placeholder: 'box, tablet, bottle…' },
    { name: 'reorder_level', label: 'Reorder level (low-stock alert)', store: 'column', type: 'number' },
    { name: 'expiry_date', label: 'Expiry date', store: 'column', type: 'date' },
    { name: 'date_acquired', label: 'Date received', store: 'column', type: 'date' },
    { name: 'storage', label: 'Storage location', store: 'attr', placeholder: 'e.g. Cabinet A, shelf 2' },
    ...commonEnd,
  ],
  columns: [
    { label: 'Item', render: nameDesc },
    { label: 'Type', render: (e) => e.item_type },
    { label: 'On hand', render: qty },
    { label: 'Reorder at', render: (e) => e.reorder_level ?? '—' },
    { label: 'Expiry', render: (e) => <DateBadge date={e.expiry_date} expiredLabel="Expired" /> },
    { label: 'Batch', render: (e) => attr(e, 'batch_no') },
    { label: 'Stock', render: (e) => <StockBadge e={e} /> },
  ],
  alerts: [
    { value: 'low', label: 'Low stock' },
    { value: 'out', label: 'Out of stock' },
    { value: 'expiring', label: `Expiring in ${SOON_DAYS} days` },
    { value: 'expired', label: 'Expired' },
  ],
  features: { stock: true, loans: false },
}

const COMPUTER: DeptProfile = {
  key: 'computer',
  navLabel: 'IT Assets',
  itemWord: 'device',
  fields: [
    { name: 'name', label: 'Device / item name', store: 'column', required: true, placeholder: 'e.g. Desktop PC' },
    { name: 'item_type', label: 'Type', store: 'column', type: 'select', options: opts('Desktop', 'Laptop', 'Monitor', 'Printer', 'Network device', 'Peripheral', 'Software / license', 'Other') },
    { name: 'asset_no', label: 'Asset tag', store: 'column' },
    { name: 'description', label: 'Brand / model', store: 'column' },
    { name: 'serial_no', label: 'Serial no.', store: 'column' },
    { name: 'room', label: 'Lab / room', store: 'column' },
    { name: 'station', label: 'PC / station no.', store: 'attr' },
    { name: 'os', label: 'Operating system', store: 'attr' },
    { name: 'specs', label: 'Specs (CPU, RAM, storage)', store: 'attr', wide: true },
    { name: 'quantity', label: 'Quantity', store: 'column', type: 'number', defaultValue: '1' },
    { name: 'unit', label: 'Unit', store: 'column', defaultValue: 'PCS' },
    { name: 'date_acquired', label: 'Date purchased', store: 'column', type: 'date' },
    { name: 'warranty_until', label: 'Warranty until', store: 'column', type: 'date' },
    { name: 'status', label: 'Condition', store: 'column', type: 'select', options: STATUSES, defaultValue: 'serviceable' },
    ...commonEnd,
  ],
  columns: [
    { label: 'Asset tag', render: (e) => e.asset_no },
    { label: 'Device', render: nameDesc },
    { label: 'Type', render: (e) => e.item_type },
    { label: 'Station / room', render: (e) => [attr(e, 'station'), e.room].filter(Boolean).join(' · ') },
    { label: 'Specs', render: (e) => attr(e, 'specs') },
    { label: 'Warranty', render: (e) => <DateBadge date={e.warranty_until} expiredLabel="Expired" /> },
    { label: 'Condition', render: cond },
  ],
  alerts: [
    { value: 'attention', label: 'Needs attention' },
    { value: 'warranty_soon', label: `Warranty ends in ${SOON_DAYS} days` },
    { value: 'warranty_expired', label: 'Warranty expired' },
  ],
  features: { stock: false, loans: true },
}

/** Which layout a department uses is decided by its code (AIRCRAFT, CLINIC, COMPLAB). */
export function profileFor(code?: string | null): DeptProfile {
  if (code === 'CLINIC') return CLINIC
  if (code === 'COMPLAB') return COMPUTER
  return AIRCRAFT
}

/** Columns for the mixed "all departments" list an admin sees. */
export const GENERIC_COLUMNS: ColumnDef[] = [
  { label: 'Item', render: nameDesc },
  { label: 'Department', render: (e) => e.department?.name },
  { label: 'Type / category', render: (e) => e.item_type ?? e.category },
  { label: 'Qty', render: qty },
  { label: 'Condition', render: cond },
]