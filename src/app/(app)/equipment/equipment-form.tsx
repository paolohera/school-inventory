import { saveEquipment } from './actions'
import { profileFor, type FieldDef } from '@/lib/department-profiles'
import type { Department, Equipment } from '@/lib/types'

function valueOf(f: FieldDef, e?: Equipment): string {
  if (!e) return f.defaultValue ?? ''
  const v = f.store === 'attr' ? e.attributes?.[f.name] : (e as unknown as Record<string, unknown>)[f.name]
  return v == null ? '' : String(v)
}

function Control({ f, value }: { f: FieldDef; value: string }) {
  if (f.type === 'select') {
    return (
      <select name={f.name} defaultValue={value}>
        {!f.options?.some(([v]) => v === f.defaultValue) && <option value="">—</option>}
        {f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    )
  }
  if (f.type === 'textarea') return <textarea name={f.name} rows={2} defaultValue={value} />
  return (
    <input
      name={f.name}
      type={f.type ?? 'text'}
      min={f.type === 'number' ? 0 : undefined}
      defaultValue={value}
      required={f.required}
      placeholder={f.placeholder}
    />
  )
}

export function EquipmentForm({ department, equipment }: { department: Department; equipment?: Equipment }) {
  const view = profileFor(department.code)
  return (
    <form action={saveEquipment} className="card form">
      {equipment && <input type="hidden" name="id" value={equipment.id} />}
      <input type="hidden" name="department_id" value={department.id} />
      <label>Department<input value={department.name} disabled /></label>

      {view.fields.map((f) => (
        <label key={f.name} className={f.wide ? 'wide' : undefined}>
          {f.label}{f.required ? ' *' : ''}
          <Control f={f} value={valueOf(f, equipment)} />
        </label>
      ))}

      <div className="wide inline">
        <button type="submit">{equipment ? 'Save changes' : `Add ${view.itemWord}`}</button>
        <a className="btn ghost" href="/equipment">Cancel</a>
      </div>
    </form>
  )
}