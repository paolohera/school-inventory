import { saveEquipment } from './actions'
import { SubmitButton } from '@/components/ui/submit-button'
import { ValidatedForm } from '@/components/ui/validated-form'
import { profileFor, type FieldDef } from '@/lib/department-profiles'
import type { Department, Equipment } from '@/lib/types'

function valueOf(f: FieldDef, e?: Equipment): string {
  if (!e) return f.defaultValue ?? ''
  const v = f.store === 'attr' ? e.attributes?.[f.name] : (e as unknown as Record<string, unknown>)[f.name]
  return v == null ? '' : String(v)
}

function Control({ f, value, readOnly }: { f: FieldDef; value: string; readOnly?: boolean }) {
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
      readOnly={readOnly}
      required={f.required}
      placeholder={f.placeholder}
    />
  )
}

export function EquipmentForm({
  department,
  equipment,
  draftKey,
  restoreDraft = false,
}: {
  department: Department
  equipment?: Equipment
  draftKey?: string
  restoreDraft?: boolean
}) {
  const view = profileFor(department.code)
  const lockQty = (f: FieldDef) => !!equipment && view.features.stock && f.name === 'quantity'
  return (
    <ValidatedForm action={saveEquipment} className="card form" draftKey={draftKey} restoreDraft={restoreDraft}>
      {equipment && <input type="hidden" name="id" value={equipment.id} />}
      <input type="hidden" name="department_id" value={department.id} />
      <label>Department<input value={department.name} disabled /></label>

      {view.fields.map((f) => (
        <label key={f.name} className={f.wide ? 'wide' : undefined}>
          {f.label}{f.required ? ' *' : ''}
          <Control f={f} value={valueOf(f, equipment)} readOnly={lockQty(f)} />
          {lockQty(f) && <span className="field-hint">Change stock from the Stock page so it is recorded in the stock log.</span>}
        </label>
      ))}

      <div className="wide inline">
        <SubmitButton>{equipment ? 'Save changes' : `Add ${view.itemWord}`}</SubmitButton>
        <a className="btn ghost" href="/equipment">Cancel</a>
      </div>
    </ValidatedForm>
  )
}