export type Role = 'admin' | 'staff'

export type Department = {
  id: string
  name: string
  code: string
  description: string | null
}

export type Profile = {
  id: string
  email: string | null
  full_name: string
  role: Role
  department_id: string | null
  active: boolean
  department: { id: string; name: string; code: string } | null
}

export type Equipment = {
  id: string
  department_id: string
  asset_no: string | null
  name: string
  description: string | null
  serial_no: string | null
  quantity: number
  unit: string
  category: string | null
  building: string | null
  room: string | null
  date_acquired: string | null
  status: string
  remarks: string | null
  archived: boolean
  item_type: string | null
  expiry_date: string | null
  reorder_level: number | null
  warranty_until: string | null
  is_low_stock: boolean
  attributes: Record<string, string> | null
  on_loan?: number
  department?: { name: string } | null
}

export type StockMovement = {
  id: number
  equipment_id: string
  kind: 'received' | 'issued' | 'adjustment'
  quantity: number
  balance_after: number
  person: string | null
  reason: string | null
  user_name: string | null
  created_at: string
  equipment?: { name: string; description: string | null; unit: string } | null
}

export type Loan = {
  id: number
  equipment_id: string
  department_id: string
  borrower: string
  quantity: number
  purpose: string | null
  borrowed_at: string
  due_date: string | null
  returned_at: string | null
  return_condition: 'good' | 'damaged' | 'lost' | null
  return_notes: string | null
  lent_by_name: string | null
  received_by_name: string | null
  equipment?: { name: string; description: string | null; unit: string; asset_no: string | null } | null
}

export type OpenLoan = {
  id: number
  borrower: string
  quantity: number
  due_date: string | null
  borrowed_at: string
  equipment: { name: string } | null
}