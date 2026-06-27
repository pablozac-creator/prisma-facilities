import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, ExternalLink } from 'lucide-react'
import Badge from './ui/Badge'

const EST = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Progreso' },
  cerrada:     { v: 'success', l: 'Cerrada' },
  certificada: { v: 'success', l: 'Certificada' },
}
const PRI = {
  baja:    { v: 'neutral', l: 'Baja' },
  media:   { v: 'info',    l: 'Media' },
  alta:    { v: 'warning', l: 'Alta' },
  urgente: { v: 'danger',  l: 'Urgente' },
}

function colorSector(sectorId, ots) {
  const sOts = ots.filter(o => o.sector_id === sectorId && !['cerrada','certificada'].includes(o.estado))
  if (sOts.some(o => o.prioridad === 'urgente')) return '#EF4444'
  if (sOts.some(o => o.prioridad === 'alta'))    return '#F59E0B'
  if (sOts.some(o => o.estado === 'en_progreso')) return '#E8721A'
  if (sOts.length > 0)                            return '#3B82F6'
  return null
}

function otsSector(sectorId, ots) {
  return ots.filter(o => o.sector_id === sectorId && !['cerrada','certificada'].includes(o.estado))
}

// SVG blueprint compacto
function PlanoSVG({ sectores, ots }) {
  const sectorMap = Object.fromEntries(sectores.map(s => [s.nombre, s]))

  const zonas = [
    { nombre: 'Silos DMP',             x: 20,  y: 40,  w: 100, h: 120, rx: 5 },
    { nombre: 'Secado 01',             x: 20,  y: 170, w: 100, h: 80,  rx: 5 },
    { nombre: 'Secado 02',             x: 20,  y: 260, w: 100, h: 80,  rx: 5 },
    { nombre: 'GLP',                   x: 20,  y: 350, w: 100, h: 55,  rx: 5 },
    { nombre: 'DMP',                   x: 135, y: 40,  w: 130, h: 120, rx: 5 },
    { nombre: 'Celda de Acopio 01',    x: 280, y: 40,  w: 130, h: 120, rx: 5 },
    { nombre: 'Linea Principal',       x: 280, y: 175, w: 280, h: 80,  rx: 5 },
    { nombre: 'Blancheado',            x: 425, y: 40,  w: 130, h: 120, rx: 5 },
    { nombre: 'Almacenaje y Precarga', x: 570, y: 40,  w: 190, h: 120, rx: 5 },
    { nombre: 'Oficinas de Planta',    x: 570, y: 10,  w: 190, h: 25,  rx: 3 },
    { nombre: 'Taller y Panol',        x: 280, y: 270, w: 150, h: 80,  rx: 5 },
    { nombre: 'Camara de Frio',        x: 445, y: 270, w: 130, h: 80,  rx: 5 },
    { nombre: 'Sector de Carga',       x: 590, y: 270, w: 170, h: 80,  rx: 5 },
  ]

  function bgZona(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 'rgba(255,255,255,0.04)'
    const sOts = otsSector(s.id, ots)
    if (sOts.some(o => o.prioridad === 'urgente')) return 'rgba(239,68,68,0.2)'
    if (sOts.some(o => o.prioridad === 'alta'))    return 'rgba(245,158,11,0.18)'
    if (sOts.some(o => o.estado === 'en_progreso')) return 'rgba(232,114,26,0.18)'
    if (sOts.length > 0)                            return 'rgba(59,130,246,0.14)'
    return 'rgba(255,255,255,0.04)'
  }

  function borderZona(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 'rgba(255,255,255,0.08)'
    const sOts = otsSector(s.id, ots)
    if (sOts.some(o => o.prioridad === 'urgente')) return '#EF4444'
    if (sOts.some(o => o.prioridad === 'alta'))    return '#F59E0B'
    if (sOts.some(o => o.estado === 'en_progreso')) return '#E8721A'
    if (sOts.length > 0)                            return '#3B82F6'
    return 'rgba(255,255,255,0.1)'
  }

  function countZona(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 0
    return otsSector(s.id, ots).length
  }

  return (
    <svg viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      <rect width="800" height="420" fill="#07101A" />
      <defs>
        <pattern id="gridm" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="800" height="420" fill="url(#gridm)" />
      <rect x="12" y="8" width="776" height="370" rx="10" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="6 4" />

      {zonas.map(z => {
        const count = countZona(z.nombre)
        return (
          <g key={z.nombre}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={z.rx}
              fill={bgZona(z.nombre)} stroke={borderZona(z.nombre)} strokeWidth={count > 0 ? 1.5 : 0.8} />
            <text x={z.x + z.w / 2} y={z.y + z.h / 2 - (count > 0 ? 8 : 0)}
              textAnchor="middle" dominantBaseline="middle"
              fill={count > 0 ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.28)'}
              fontSize={z.w > 120 ? 9 : 7.5} fontFamily="Inter" fontWeight={count > 0 ? '600' : '400'}>
              {z.nombre}
            </text>
            {count > 0 && (
              <>
                <circle cx={z.x + z.w / 2} cy={z.y + z.h / 2 + 11} r="10"
                  fill={borderZona(z.nombre)} opacity="0.9" />
                <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 11}
                  textAnchor="middle" dominantBaseline="middle"
                  fill="#fff" fontSize="9" fontFamily="Montserrat" fontWeight="800">
                  {count}
                </text>
              </>
            )}
          </g>
        )
      })}

      <text x="400" y="408" textAnchor="middle" fill="rgba(255,255,255,0.15)" fontSize="8" fontFamily="Montserrat" fontWeight="600" letterSpacing="2">
        PLANTA MSU AGRO
      </text>
    </svg>
  )
}

export default function PlanoMini({ sectores = [], ots = [], detallePath = null, height = 300 }) {
  const navigate = useNavigate()
  const [sectorActivo, setSectorActivo] = useState(null)

  const sectorInfo = sectorActivo ? sectores.find(s => s.id === sectorActivo) : null
  const otsActivas = sectorActivo ? otsSector(sectorActivo, ots) : []
  const totalActivas = ots.filter(o => !['cerrada','certificada'].includes(o.estado)).length

  return (
    <div style={{ position: 'relative' }}>
      {/* Mapa */}
      <div style={{ position: 'relative', height, borderRadius: 10, overflow: 'hidden', background: '#07101A' }}>
        <PlanoSVG sectores={sectores} ots={ots} />

        {/* Pins interactivos sobre el SVG */}
        {sectores.map(sector => {
          const color   = colorSector(sector.id, ots) ?? sector.color ?? '#6B7280'
          const count   = otsSector(sector.id, ots).length
          const isActive= sectorActivo === sector.id
          const top     = sector.pin_top  ?? '50%'
          const left    = sector.pin_left ?? '50%'

          return (
            <div
              key={sector.id}
              onClick={() => setSectorActivo(isActive ? null : sector.id)}
              title={sector.nombre}
              style={{
                position: 'absolute', top, left,
                transform: 'translate(-50%, -50%)',
                cursor: 'pointer', zIndex: isActive ? 10 : 2,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {/* Pulse ring urgente */}
                {ots.filter(o => o.sector_id === sector.id && o.prioridad === 'urgente' && !['cerrada','certificada'].includes(o.estado)).length > 0 && (
                  <div style={{ position: 'absolute', width: 28, height: 28, borderRadius: '50%', border: `2px solid ${color}`, animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite', opacity: 0.5, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }} />
                )}
                <div style={{
                  width: isActive ? 26 : count > 0 ? 20 : 13,
                  height: isActive ? 26 : count > 0 ? 20 : 13,
                  borderRadius: '50%',
                  background: isActive ? color : count > 0 ? color : 'rgba(255,255,255,0.12)',
                  border: `2px solid ${isActive ? '#fff' : color}`,
                  boxShadow: count > 0 ? `0 0 8px ${color}55` : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.15s',
                  fontSize: 8, fontWeight: 800, color: '#fff', fontFamily: 'Montserrat',
                }}>
                  {count > 0 ? count : ''}
                </div>
                {(isActive || count > 0) && (
                  <div style={{
                    marginTop: 2, whiteSpace: 'nowrap',
                    fontFamily: 'Inter', fontSize: '0.55rem', fontWeight: 600,
                    color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                    background: isActive ? 'rgba(0,0,0,0.7)' : 'transparent',
                    padding: isActive ? '1px 4px' : 0, borderRadius: 3,
                    pointerEvents: 'none',
                  }}>
                    {sector.nombre}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Tooltip sector activo */}
      {sectorActivo && (
        <div style={{
          position: 'absolute', right: 8, top: 8, width: 220, zIndex: 20,
          background: 'rgba(13,24,41,0.97)', border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 10, padding: '0.875rem', backdropFilter: 'blur(8px)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <span style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: '#fff' }}>
              {sectorInfo?.nombre}
            </span>
            <button onClick={() => setSectorActivo(null)} style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', padding: 2 }}>
              <X size={13} />
            </button>
          </div>

          {otsActivas.length === 0 ? (
            <p style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', fontStyle: 'italic', margin: 0 }}>
              Sin OTs activas
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {otsActivas.map(ot => {
                const e = EST[ot.estado] ?? EST.pendiente
                const p = PRI[ot.prioridad] ?? PRI.media
                return (
                  <div
                    key={ot.id}
                    onClick={() => detallePath && navigate(`${detallePath}/${ot.id}`)}
                    style={{
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
                      borderRadius: 7, padding: '0.5rem 0.6rem',
                      cursor: detallePath ? 'pointer' : 'default',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={ev => { if (detallePath) ev.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
                    onMouseLeave={ev => { if (detallePath) ev.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.62rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                        {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                      </span>
                      <div style={{ display: 'flex', gap: 3 }}>
                        <Badge variant={p.v}>{p.l}</Badge>
                      </div>
                    </div>
                    <div style={{ fontFamily: 'Inter', fontSize: '0.73rem', color: 'var(--gray-300)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 3 }}>
                      {ot.titulo}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Badge variant={e.v}>{e.l}</Badge>
                      {detallePath && <ExternalLink size={10} color="var(--gray-700)" />}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          {[
            { color: '#EF4444', label: 'Urgente' },
            { color: '#F59E0B', label: 'Alta' },
            { color: '#E8721A', label: 'En Progreso' },
            { color: '#3B82F6', label: 'Asignada' },
          ].map(({ color, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: color }} />
              <span style={{ fontFamily: 'Inter', fontSize: '0.62rem', color: 'var(--gray-700)' }}>{label}</span>
            </div>
          ))}
        </div>
        <span style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-700)' }}>
          {totalActivas} OTs activas · clic en sector para ver detalle
        </span>
      </div>

      <style>{`
        @keyframes ping {
          75%, 100% { transform: translate(-50%,-50%) scale(1.8); opacity: 0; }
        }
      `}</style>
    </div>
  )
}
