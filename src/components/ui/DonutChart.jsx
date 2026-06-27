/**
 * DonutChart — pure SVG, no external dependencies.
 * Props:
 *   data: [{ label, value, color }]
 *   size: number (px, default 160)
 *   thickness: number (px, default 28)
 *   centerLabel: string (shown in center)
 *   centerSub: string (subtitle in center)
 *   showLegend: bool (default true)
 */
export default function DonutChart({
  data = [],
  size = 160,
  thickness = 28,
  centerLabel = '',
  centerSub = '',
  showLegend = true,
}) {
  const total = data.reduce((s, d) => s + (d.value ?? 0), 0)
  if (total === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size/2} cy={size/2} r={(size - thickness) / 2}
            fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={thickness} />
          <text x={size/2} y={size/2 - 6} textAnchor="middle" dominantBaseline="middle"
            fontFamily="Montserrat" fontWeight={700} fontSize={size * 0.14} fill="rgba(255,255,255,0.2)">
            —
          </text>
        </svg>
        {showLegend && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px', justifyContent: 'center' }}>
            {data.map(d => (
              <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                {d.label}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const r = (size - thickness) / 2
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * r

  let offset = 0
  const slices = data.map(d => {
    const pct = d.value / total
    const dash = pct * circumference
    const slice = { ...d, pct, dash, offset }
    offset += dash
    return slice
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
        {/* Track */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={thickness} />
        {/* Slices */}
        {slices.map((s, i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={s.color} strokeWidth={thickness}
            strokeDasharray={`${s.dash} ${circumference - s.dash}`}
            strokeDashoffset={-s.offset}
            strokeLinecap="butt"
          />
        ))}
        {/* Center text — counter-rotate */}
        <g transform={`rotate(90 ${cx} ${cy})`}>
          {centerLabel && (
            <text x={cx} y={cy - (centerSub ? size * 0.045 : 0)}
              textAnchor="middle" dominantBaseline="middle"
              fontFamily="Montserrat" fontWeight={800}
              fontSize={size * 0.17} fill="#fff">
              {centerLabel}
            </text>
          )}
          {centerSub && (
            <text x={cx} y={cy + size * 0.1}
              textAnchor="middle" dominantBaseline="middle"
              fontFamily="Inter" fontWeight={500}
              fontSize={size * 0.085} fill="var(--gray-600)">
              {centerSub}
            </text>
          )}
        </g>
      </svg>

      {showLegend && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', justifyContent: 'center' }}>
          {data.map(d => (
            <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
              <span style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-400)' }}>
                {d.label}
              </span>
              <span style={{ fontFamily: 'Montserrat', fontSize: '0.7rem', fontWeight: 700, color: '#fff' }}>
                {d.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
