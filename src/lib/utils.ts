export const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.trim() : '')
export const orNull = (v: FormDataEntryValue | null) => str(v) || null
