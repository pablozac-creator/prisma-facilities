const VARIANTS = {
  success: { bg: 'rgba(16,185,129,0.12)', color: '#10B981', border: 'rgba(16,185,129,0.25)' },
  warning: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: 'rgba(245,158,11,0.25)' },
  danger:  { bg: 'rgba(239,68,68,0.12)',  color: '#EF4444', border: 'rgba(239,68,68,0.25)' },
  info:    { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6', border: 'rgba(59,130,246,0.25)' },
  neutral: { bg: 'rgba(159,178,190,0.1)', color: '#9FB2BE', border: 'rgba(159,178,190,0.2)' },
  orange:  { bg: 'rgba(232,114,26,0.12)', color: '#E8721A', border: 'rgba(232,114,26,0.25)' },
}

export default function Badge({ variant = 'neutral', children }) {
  const v = VARIANTS[variant] ?? VARIANTS.neutral
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 99,
      fontFamily: 'Inter', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.04em',
      background: v.bg, color: v.color, border: `1px solid ${v.border}`,
      whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  )
}
