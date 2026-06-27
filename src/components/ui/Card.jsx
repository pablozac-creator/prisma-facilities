export default function Card({ children, style, title, action }) {
  return (
    <div style={{
      background: 'var(--navy-900)', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 'var(--radius-md)', overflow: 'hidden', ...style,
    }}>
      {title && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)',
        }}>
          <span style={{ fontFamily: 'Montserrat', fontWeight: 700, fontSize: '0.82rem', color: 'var(--gray-200)', letterSpacing: '0.02em' }}>
            {title}
          </span>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}
