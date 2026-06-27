export function PrismaLogo({ size = 32 }) {
  return (
    <svg viewBox="0 0 64 64" style={{ width: size, height: size, flex: '0 0 auto' }}>
      <line x1="4" y1="32" x2="19" y2="32" stroke="#9FB2C6" strokeWidth="3.4" strokeLinecap="round"/>
      <path d="M26 9 L14 50 L40 50 Z" fill="#fff"/>
      <line x1="34" y1="31" x2="60" y2="19" stroke="#E8721A" strokeWidth="3.4" strokeLinecap="round"/>
      <line x1="34" y1="32" x2="60" y2="32" stroke="#E89A4A" strokeWidth="3.4" strokeLinecap="round"/>
      <line x1="34" y1="33" x2="60" y2="45" stroke="#B05828" strokeWidth="3.4" strokeLinecap="round"/>
    </svg>
  )
}
