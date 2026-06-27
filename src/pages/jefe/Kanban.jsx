import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, FileText, Map, LayoutDashboard, CalendarDays, ArrowRight, User } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { useInstalacion } from '../../context/InstalacionContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/jefe',                 label: 'Dashboard',       icon: ClipboardList },
  { path: '/jefe/ordenes',         label: 'Ordenes',         icon: FileText },
  { path: '/jefe/kanban',          label: 'Kanban',          icon: LayoutDashboard },
  { path: '/jefe/lookahead',       label: 'Lookahead 15d',   icon: CalendarDays },
  { path: '/jefe/jornadas',        label: 'Jornadas',        icon: Clock },
  { path: '/jefe/informe-semanal', label: 'Informes',        icon: FileText },
  { path: '/jefe/certificaciones', label: 'Certificaciones', icon: CheckCircle },
  { path: '/jefe/plano',           label: 'Plano',           icon: Map },
]

const COLUMNAS = [
  { estado: 'pendiente',   label: 'Pendiente',   color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
  { estado: 'asignada',    label: 'Asignada',    color: '#3B82F6', bg: 'rgba(59,130,246,0.08)' },
  { estado: 'en_progreso', label: 'En Progreso', color: '#E8721A', bg: 'rgba(232,114,26,0.08)' },
  { estado: 'cerrada',     label: 'Cerrada',     color: '#10B981', bg: 'rgba(16,185,129,0.08)' },
]

const SIGUIENTE = { pendiente: 'asignada', asignada: 'en_progreso', en_progreso: 'cerrada' }
const LABEL_SIG = { pendiente: 'Asignar', asignada: 'Iniciar', en_progreso: 'Cerrar' }

const PRIO_COLOR = {
  urgente: '#EF4444', alta: '#F59E0B', media: '#3B82F6', baja: '#546670'
}
const PRIO_DOT = { urgente: '●', alta: '●', media: '●', baja: '●' }

export default function Kanban() {
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)
  const [advancing, setAdvancing] = useState(null)
  const [filtroTipo, setFiltroTipo] = useState('todos')

  useEffect(() => { if (instalacion?.id) fetchOts() }, [instalacion?.id])

  async function fetchOts() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,prioridad,estado,sector_id,created_at,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
      .eq('instalacion_id', instalacion.id)
      .not('estado', 'in', '("certificada","rechazada")')
      .order('created_at', { ascending: false })
    setOts(data ?? [])
    setLoading(false)
  }

  async function avanzar(ot) {
    const sig = SIGUIENTE[ot.estado]
    if (!sig) return
    setAdvancing(ot.id)
    const upd = { estado: sig }
    if (sig === 'cerrada') upd.fecha_cierre = new Date().toISOString()
    await supabase.from('ordenes_trabajo').update(upd).eq('id', ot.id)
    setOts(prev => prev.map(o => o.id === ot.id ? { ...o, ...upd } : o))
    setAdvancing(null)
  }

  const porEstado = (estado) => {
    let base = ots.filter(o => o.estado === estado)
    if (filtroTipo !== 'todos') base = base.filter(o => o.tipo === filtroTipo)
    const pOrder = { urgente: 0, alta: 1, media: 2, baja: 3 }
    return base.sort((a, b) => (pOrder[a.prioridad] ?? 2) - (pOrder[b.prioridad] ?? 2))
  }

  return (
    <Layout menuItems={MENU} fullPage>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1.25rem 1.75rem', borderBottom: '1px solid rgba(255,255,255,0.05)',
          background: 'var(--navy-900)', flexShrink: 0,
        }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: 2 }}>
              Kanban — Órdenes de Trabajo
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · {ots.length} órdenes activas
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {['todos','OT','OTA'].map(t => (
              <button key={t} onClick={() => setFiltroTipo(t)} style={{
                padding: '0.35rem 0.875rem', borderRadius: 7, border: 'none', cursor: 'pointer',
                fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                background: filtroTipo === t ? 'var(--orange-500)' : 'rgba(255,255,255,0.06)',
                color: filtroTipo === t ? '#fff' : 'var(--gray-400)',
              }}>{t === 'todos' ? 'Todos' : t}</button>
            ))}
          </div>
        </div>

        {/* Tablero */}
        <div style={{ flex: 1, display: 'flex', gap: '1rem', padding: '1.25rem 1.75rem', overflowX: 'auto', overflowY: 'hidden' }}>
          {COLUMNAS.map(col => {
            const cards = porEstado(col.estado)
            return (
              <div key={col.estado} style={{
                minWidth: 280, maxWidth: 320, flex: '0 0 280px',
                display: 'flex', flexDirection: 'column', gap: 0,
              }}>
                {/* Cabecera columna */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.6rem 0.875rem', background: col.bg,
                  borderRadius: '10px 10px 0 0',
                  borderTop: `3px solid ${col.color}`,
                  border: `1px solid rgba(255,255,255,0.06)`,
                  borderBottom: 'none',
                }}>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: col.color, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {col.label}
                  </span>
                  <span style={{
                    width: 22, height: 22, borderRadius: '50%',
                    background: col.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 700, color: '#fff',
                  }}>{cards.length}</span>
                </div>

                {/* Cards */}
                <div style={{
                  flex: 1, overflowY: 'auto', padding: '0.5rem',
                  background: 'rgba(255,255,255,0.015)',
                  border: '1px solid rgba(255,255,255,0.06)', borderTop: 'none',
                  borderRadius: '0 0 10px 10px',
                  display: 'flex', flexDirection: 'column', gap: 8,
                  minHeight: 200,
                }}>
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} style={{ height: 100, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
                    ))
                  ) : cards.length === 0 ? (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-700)', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: 8 }}>
                      Sin órdenes
                    </div>
                  ) : cards.map(ot => (
                    <div key={ot.id} style={{
                      background: 'var(--navy-800)',
                      border: `1px solid rgba(255,255,255,0.06)`,
                      borderLeft: `3px solid ${PRIO_COLOR[ot.prioridad] ?? 'var(--gray-600)'}`,
                      borderRadius: 9, padding: '0.75rem',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s',
                    }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}
                    >
                      {/* Número + tipo */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                          {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                        </span>
                        <span style={{ fontFamily: 'Inter', fontSize: '0.62rem', fontWeight: 700, color: PRIO_COLOR[ot.prioridad] }}>
                          {PRIO_DOT[ot.prioridad]} {ot.prioridad?.toUpperCase()}
                        </span>
                      </div>

                      {/* Título */}
                      <div
                        onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                        style={{ fontFamily: 'Inter', fontSize: '0.8rem', fontWeight: 500, color: 'var(--gray-200)', marginBottom: 6, lineHeight: 1.35 }}
                      >
                        {ot.titulo}
                      </div>

                      {/* Meta */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 8 }}>
                        {ot.sectores?.nombre && (
                          <span style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-600)' }}>
                            📍 {ot.sectores.nombre}
                          </span>
                        )}
                        {ot.profiles?.nombre && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-600)' }}>
                            <User size={10} /> {ot.profiles.nombre}
                          </span>
                        )}
                      </div>

                      {/* Botón avanzar estado */}
                      {SIGUIENTE[ot.estado] && (
                        <button
                          onClick={() => avanzar(ot)}
                          disabled={advancing === ot.id}
                          style={{
                            width: '100%', padding: '0.35rem', border: 'none', borderRadius: 6, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                            background: 'rgba(255,255,255,0.05)',
                            color: 'var(--gray-400)', fontFamily: 'Inter', fontSize: '0.7rem', fontWeight: 600,
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(232,114,26,0.15)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                        >
                          {advancing === ot.id
                            ? <span style={{ width: 12, height: 12, border: '2px solid rgba(232,114,26,0.3)', borderTopColor: 'var(--orange-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                            : <><ArrowRight size={11} /> {LABEL_SIG[ot.estado]}</>
                          }
                        </button>
                      )}
                      {!SIGUIENTE[ot.estado] && (
                        <div style={{ textAlign: 'center', fontFamily: 'Inter', fontSize: '0.65rem', color: 'var(--green)', fontWeight: 600 }}>
                          ✓ Completada
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Layout>
  )
}
