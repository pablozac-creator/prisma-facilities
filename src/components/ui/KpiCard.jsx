export default function KpiCard({ icon: Icon, label, value, sub, color = 'var(--orange-500)', loading }) {
  if (loading) return (
    <div style={{ background: 'var(--navy-900)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
      <div style={{ width: 80, height: 12, background: 'var(--navy-600)', borderRadius: 4, marginBottom: 12, animation: 'pulse-sk 1.4s ease infinite' }} />
      <div style={{ width: 50, height: 28, background: 'var(--navy-600)', borderRadius: 4, animation: 'pulse-sk 1.4s ease infinite' }} />
    </div>
  )
  return (
    <div style={{
      background: 'var(--navy-900)', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 'var(--radius-md)', padding: '1.25rem',
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gray-600)' }}>
          {label}
        </span>
        {Icon && <Icon size={16} style={{ color }} strokeWidth={1.8} />}
      </div>
      <div style={{ fontFamily: 'Montserrat', fontWeight: 700, fontSize: '1.75rem', color: '#fff', lineHeight: 1 }}>
        {value ?? '—'}
      </div>
      {sub && <div style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>{sub}</div>}
    </div>
  )
}
