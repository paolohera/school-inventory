export const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.trim() : '')
export const orNull = (v: FormDataEntryValue | null) => str(v) || null

/** "pc", "PC.", "pieces" -> "PCS"; anything else (box, tablet, bottle...) is kept as typed. */
export const normalizeUnit = (v: string | null | undefined) => {
  const u = (v ?? '').trim()
  return /^(pc|pcs|piece|pieces)\.?$/i.test(u) ? 'PCS' : u
}