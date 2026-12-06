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
  department?: { name: string } | null
}