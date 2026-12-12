import { AnimatedNumber } from './animated-number'

export type Segment = { label: string; value: number; color: string }

// Pure SVG donut: server-rendered, no chart library.
export function DonutChart({ segments, centerLabel }: { segments: Segment[]; centerLabel: string }) {
  const total = segments.reduce((n, s) => n + s.value, 0)
  const R = 70
  const C = 2 * Math.PI * R
  let offset = 0
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const len = (s.value / total) * C
      const arc = { s, len, offset }
      offset += len
      return arc
    })

  return (
    <div className="donut-wrap">
      <div className="donut" role="img" aria-label={`${total} ${centerLabel}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
        <svg viewBox="0 0 180 180" width="180" height="180">
          <g transform="rotate(-90 90 90)">
            <circle cx="90" cy="90" r={R} fill="none" stroke="#EEF0EA" strokeWidth="22" />
            {arcs.map(({ s, len, offset: o }) => (
              <circle
                key={s.label}
                cx="90" cy="90" r={R} fill="none" stroke={s.color} strokeWidth="22"
                strokeDasharray={`${Math.max(len - (arcs.length > 1 ? 2 : 0), 0.5)} ${C}`}
                strokeDashoffset={-o}
              />
            ))}
          </g>
        </svg>
        <div className="donut-center">
          <div className="n"><AnimatedNumber value={total} id={`donut-${centerLabel}`} /></div>
          <div className="l">{centerLabel}</div>
        </div>
      </div>
      <ul className="legend">
        {segments.map((s) => (
          <li key={s.label} className={s.value === 0 ? 'zero' : undefined}>
            <span className="dot" style={{ background: s.color }} />
            <span>{s.label}</span>
            <span className="v">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}