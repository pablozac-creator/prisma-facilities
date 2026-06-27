import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, FileText, Map, X, ExternalLink, AlertTriangle , LayoutDashboard, CalendarDays, BarChart2 } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { useInstalacion } from '../../context/InstalacionContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/jefe',                 label: 'Dashboard',       icon: ClipboardList },
  { path: '/jefe/ordenes',         label: 'Ordenes',         icon: FileText },
  { path: '/jefe/lookahead',       label: 'Lookahead 15d',   icon: CalendarDays },
  { path: '/jefe/jornadas',        label: 'Jornadas',        icon: Clock },
  { path: '/jefe/informe-semanal', label: 'Informes',        icon: BarChart2 },
  { path: '/jefe/certificaciones', label: 'Certificaciones', icon: CheckCircle },
  { path: '/jefe/plano',           label: 'Plano',           icon: Map },
]

const EST_COLOR = {
  pendiente:   '#F59E0B',
  asignada:    '#3B82F6',
  en_progreso: '#E8721A',
  cerrada:     '#10B981',
  certificada: '#10B981',
}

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

// URL del plano MSU AGRO — reemplazable con imagen real
const PLANO_URL = null

export default function PlanoInstalacion() {
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)
  const [sectorActivo, setSectorActivo] = useState(null)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const planoRef = useRef(null)

  useEffect(() => { if (instalacion?.id) fetchOts() }, [instalacion?.id])

  async function fetchOts() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,prioridad,estado,sector_id')
      .eq('instalacion_id', instalacion.id)
      .not('sector_id', 'is', null)
      .neq('estado', 'cerrada')
      .neq('estado', 'certificada')
    setOts(data ?? [])
    setLoading(false)
  }

  const sectores = instalacion?.sectores ?? []

  function otsDelSector(sectorId) {
    return ots.filter(o => o.sector_id === sectorId)
  }

  function colorDelSector(sectorId) {
    const sectorOts = otsDelSector(sectorId)
    if (sectorOts.some(o => o.prioridad === 'urgente')) return '#EF4444'
    if (sectorOts.some(o => o.prioridad === 'alta'))    return '#F59E0B'
    if (sectorOts.some(o => o.estado === 'en_progreso')) return '#E8721A'
    if (sectorOts.length > 0)                            return '#3B82F6'
    return null
  }

  const sectorInfo = sectorActivo ? sectores.find(s => s.id === sectorActivo) : null
  const otsActivas = sectorActivo ? otsDelSector(sectorActivo) : []

  const totales = {
    urgente: ots.filter(o => o.prioridad === 'urgente').length,
    alta:    ots.filter(o => o.prioridad === 'alta').length,
    progreso:ots.filter(o => o.estado === 'en_progreso').length,
    total:   ots.length,
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '1.5rem 2rem', maxWidth: 1400, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.25rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Plano de Planta
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · {sectores.length} sectores · {totales.total} OTs activas
            </p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {totales.urgente > 0 && <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#EF4444', borderRadius: 6, padding: '3px 8px' }}>⚠ {totales.urgente} urgente{totales.urgente > 1 ? 's' : ''}</span>}
              {totales.alta > 0 && <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', color: '#F59E0B', borderRadius: 6, padding: '3px 8px' }}>{totales.alta} alta prioridad</span>}
            </div>
            <button
              onClick={fetchOts}
              style={{ background: 'none', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-500)', fontFamily: 'Inter', fontSize: '0.75rem', borderRadius: 8, padding: '0.4rem 0.875rem', cursor: 'pointer' }}
            >
              Actualizar
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.25rem', alignItems: 'start' }}>

          {/* Plano */}
          <div
            ref={planoRef}
            style={{
              position: 'relative',
              background: 'var(--navy-800)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 14, overflow: 'hidden',
              aspectRatio: '16/9',
            }}
          >
            {/* Fondo del plano */}
            {PLANO_URL ? (
              <img src={PLANO_URL} alt="Plano MSU AGRO" style={{ width: '100%', height: '100%', objectFit: 'contain', opacity: 0.7 }} />
            ) : (
              <PlanoSVG sectores={sectores} ots={ots} />
            )}

            {/* Pins de sectores */}
            {sectores.map(sector => {
              const color = colorDelSector(sector.id) ?? sector.color ?? '#6B7280'
              const count = otsDelSector(sector.id).length
              const isActive = sectorActivo === sector.id
              const top  = sector.pin_top  ?? '50%'
              const left = sector.pin_left ?? '50%'

              return (
                <div
                  key={sector.id}
                  onClick={() => setSectorActivo(isActive ? null : sector.id)}
                  title={sector.nombre}
                  style={{
                    position: 'absolute',
                    top, left,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: isActive ? 10 : 2,
                    transition: 'transform 0.15s',
                  }}
                >
                  {/* Pin */}
                  <div style={{
                    position: 'relative',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {/* Pulse ring para urgentes */}
                    {otsDelSector(sector.id).some(o => o.prioridad === 'urgente') && (
                      <div style={{
                        position: 'absolute', width: 32, height: 32, borderRadius: '50%',
                        border: `2px solid ${color}`,
                        animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite',
                        opacity: 0.5,
                      }} />
                    )}
                    <div style={{
                      width: isActive ? 28 : count > 0 ? 22 : 16,
                      height: isActive ? 28 : count > 0 ? 22 : 16,
                      borderRadius: '50%',
                      background: isActive ? color : count > 0 ? color : 'rgba(255,255,255,0.15)',
                      border: `2px solid ${isActive ? '#fff' : color}`,
                      boxShadow: count > 0 ? `0 0 10px ${color}60` : 'none',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.15s',
                      fontSize: 9, fontWeight: 800, color: '#fff', fontFamily: 'Montserrat',
                    }}>
                      {count > 0 && count}
                    </div>
                  </div>
                  {/* Label */}
                  <div style={{
                    position: 'absolute',
                    top: '100%', left: '50%', transform: 'translateX(-50%)',
                    marginTop: 4, whiteSpace: 'nowrap',
                    fontFamily: 'Inter', fontSize: '0.6rem', fontWeight: 600,
                    color: isActive ? '#fff' : count > 0 ? 'var(--gray-300)' : 'var(--gray-700)',
                    background: isActive ? 'rgba(0,0,0,0.75)' : 'transparent',
                    padding: isActive ? '2px 5px' : 0,
                    borderRadius: 4,
                    pointerEvents: 'none',
                  }}>
                    {sector.nombre}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Panel lateral */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Sector seleccionado */}
            {sectorActivo ? (
              <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
                  <div>
                    <div style={{ fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 600, color: 'var(--gray-600)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 3 }}>Sector</div>
                    <div style={{ fontFamily: 'Montserrat', fontSize: '0.95rem', fontWeight: 800, color: '#fff' }}>{sectorInfo?.nombre}</div>
                  </div>
                  <button onClick={() => setSectorActivo(null)} style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', padding: 4 }}>
                    <X size={16} />
                  </button>
                </div>

                {otsActivas.length === 0 ? (
                  <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', fontStyle: 'italic' }}>
                    Sin ordenes activas en este sector
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {otsActivas.map(ot => {
                      const e = EST[ot.estado] ?? EST.pendiente
                      const p = PRI[ot.prioridad] ?? PRI.media
                      return (
                        <div
                          key={ot.id}
                          onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                          style={{
                            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
                            borderRadius: 8, padding: '0.75rem', cursor: 'pointer',
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                          onMouseLeave={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                              {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                            </span>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <Badge variant={p.v}>{p.l}</Badge>
                            </div>
                          </div>
                          <div style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-300)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4 }}>
                            {ot.titulo}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Badge variant={e.v}>{e.l}</Badge>
                            <ExternalLink size={11} color="var(--gray-700)" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem', textAlign: 'center' }}>
                <Map size={32} color="var(--gray-700)" style={{ marginBottom: 10 }} />
                <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
                  Hacé clic en un sector para ver sus ordenes activas
                </p>
              </div>
            )}

            {/* Resumen por sector */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
                OTs por Sector
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {sectores.filter(s => otsDelSector(s.id).length > 0).map(s => {
                  const count = otsDelSector(s.id).length
                  const color = colorDelSector(s.id) ?? s.color
                  return (
                    <div key={s.id} onClick={() => setSectorActivo(s.id === sectorActivo ? null : s.id)}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.5rem', borderRadius: 6, cursor: 'pointer', background: sectorActivo === s.id ? 'rgba(255,255,255,0.05)' : 'transparent' }}
                      onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={ev => ev.currentTarget.style.background = sectorActivo === s.id ? 'rgba(255,255,255,0.05)' : 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                        <span style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)' }}>{s.nombre}</span>
                      </div>
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color }}>{count}</span>
                    </div>
                  )
                })}
                {sectores.filter(s => otsDelSector(s.id).length > 0).length === 0 && (
                  <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin OTs activas por sector</p>
                )}
              </div>
            </div>

            {/* Leyenda */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1rem 1.25rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.7rem' }}>
                Leyenda
              </h3>
              {[
                { color: '#EF4444', label: 'Urgente' },
                { color: '#F59E0B', label: 'Alta prioridad' },
                { color: '#E8721A', label: 'En progreso' },
                { color: '#3B82F6', label: 'Asignada' },
                { color: 'rgba(255,255,255,0.15)', label: 'Sin OTs' },
              ].map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, border: `1px solid ${color}`, flexShrink: 0 }} />
                  <span style={{ fontFamily: 'Inter', fontSize: '0.73rem', color: 'var(--gray-600)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>
    </Layout>
  )
}

// Plano SVG esquemático de la planta MSU AGRO
function PlanoSVG({ sectores, ots }) {
  const sectorMap = Object.fromEntries(sectores.map(s => [s.nombre, s]))

  // Definición visual de zonas (posición relativa en el SVG 800x450)
  const zonas = [
    { nombre: 'Silos DMP',             x: 20,  y: 40,  w: 100, h: 120, rx: 6 },
    { nombre: 'Secado 01',             x: 20,  y: 170, w: 100, h: 80,  rx: 6 },
    { nombre: 'Secado 02',             x: 20,  y: 260, w: 100, h: 80,  rx: 6 },
    { nombre: 'GLP',                   x: 20,  y: 350, w: 100, h: 60,  rx: 6 },
    { nombre: 'DMP',                   x: 135, y: 40,  w: 130, h: 120, rx: 6 },
    { nombre: 'Celda de Acopio 01',    x: 280, y: 40,  w: 130, h: 120, rx: 6 },
    { nombre: 'Linea Principal',       x: 280, y: 175, w: 280, h: 80,  rx: 6 },
    { nombre: 'Blancheado',            x: 425, y: 40,  w: 130, h: 120, rx: 6 },
    { nombre: 'Almacenaje y Precarga', x: 570, y: 40,  w: 190, h: 120, rx: 6 },
    { nombre: 'Oficinas de Planta',    x: 570, y: 10,  w: 190, h: 25,  rx: 4 },
    { nombre: 'Taller y Panol',        x: 280, y: 270, w: 150, h: 80,  rx: 6 },
    { nombre: 'Camara de Frio',        x: 445, y: 270, w: 130, h: 80,  rx: 6 },
    { nombre: 'Sector de Carga',       x: 590, y: 270, w: 170, h: 80,  rx: 6 },
  ]

  function otCount(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 0
    return ots.filter(o => o.sector_id === s.id).length
  }

  function zonaBg(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 'rgba(255,255,255,0.04)'
    const sOts = ots.filter(o => o.sector_id === s.id)
    if (sOts.some(o => o.prioridad === 'urgente')) return 'rgba(239,68,68,0.18)'
    if (sOts.some(o => o.prioridad === 'alta'))    return 'rgba(245,158,11,0.15)'
    if (sOts.some(o => o.estado === 'en_progreso')) return 'rgba(232,114,26,0.15)'
    if (sOts.length > 0)                            return 'rgba(59,130,246,0.12)'
    return 'rgba(255,255,255,0.04)'
  }

  function zonaBorder(nombre) {
    const s = sectorMap[nombre]
    if (!s) return 'rgba(255,255,255,0.08)'
    const sOts = ots.filter(o => o.sector_id === s.id)
    if (sOts.some(o => o.prioridad === 'urgente')) return '#EF4444'
    if (sOts.some(o => o.prioridad === 'alta'))    return '#F59E0B'
    if (sOts.some(o => o.estado === 'en_progreso')) return '#E8721A'
    if (sOts.length > 0)                            return '#3B82F6'
    return 'rgba(255,255,255,0.1)'
  }

  return (
    <svg viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      {/* Fondo */}
      <rect width="800" height="420" fill="#07101A" />
      {/* Grid tenue */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="800" height="420" fill="url(#grid)" />

      {/* Contorno general planta */}
      <rect x="12" y="8" width="776" height="370" rx="10" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="6 4" />

      {zonas.map(z => {
        const count = otCount(z.nombre)
        return (
          <g key={z.nombre}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={z.rx}
              fill={zonaBg(z.nombre)} stroke={zonaBorder(z.nombre)} strokeWidth={count > 0 ? 1.5 : 0.8} />
            <text x={z.x + z.w / 2} y={z.y + z.h / 2 - (count > 0 ? 8 : 0)}
              textAnchor="middle" dominantBaseline="middle"
              fill={count > 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.3)'}
              fontSize={z.w > 100 ? 9.5 : 7.5} fontFamily="Inter" fontWeight={count > 0 ? '600' : '400'}>
              {z.nombre}
            </text>
            {count > 0 && (
              <>
                <circle cx={z.x + z.w / 2} cy={z.y + z.h / 2 + 12} r="10"
                  fill={zonaBorder(z.nombre)} opacity="0.9" />
                <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 12}
                  textAnchor="middle" dominantBaseline="middle"
                  fill="#fff" fontSize="9" fontFamily="Montserrat" fontWeight="800">
                  {count}
                </text>
              </>
            )}
          </g>
        )
      })}

      {/* Label instalación */}
      <text x="400" y="408" textAnchor="middle" fill="rgba(255,255,255,0.2)" fontSize="9" fontFamily="Montserrat" fontWeight="600" letterSpacing="2">
        PLANTA MSU AGRO — TREXON FACILITIES
      </text>
    </svg>
  )
}
