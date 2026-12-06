export const STATUSES: ReadonlyArray<readonly [string, string]> = [
  ['serviceable', 'Serviceable'],
  ['for_repair', 'For repair'],
  ['for_calibration', 'For calibration'],
  ['partial', 'Partly condemned'],
  ['condemned', 'Condemned'],
  ['instructional', 'Instructional'],
  ['display', 'Display'],
]

export const NEEDS_ATTENTION = ['for_repair', 'for_calibration', 'partial', 'condemned']

export const statusLabel = (s: string) => STATUSES.find(([v]) => v === s)?.[1] ?? s
