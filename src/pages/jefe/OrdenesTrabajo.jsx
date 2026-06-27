import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, FileText, Plus, Map, Search, Filter,
         CalendarDays, BarChart2, LayoutDashboard, List, ArrowRight, User } from 'lucide-react'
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

const EST = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Progreso' },
  cerrada:     { v: 'success', l: 'Cerrada' },
  certificada: { v: 'success', l: 'Certificada' },
  rechazada:   { v: 'danger',  l: 'Rechazada' },
}
const PRI = {
  baja:    { v: 'neutral', l: 'Baja' },
  media:   { v: 'info',    l: 'Media' },
  alta:    { v: 'warning', l: 'Alta' },
  urgente: { v: 'danger',  l: 'Urgente' },
}

const ESTADOS = ['todos', 'pendiente', 'asignada', 'en_progreso', 'cerrada', 'certificada']
const TIPOS   = ['todos', 'OT', 'OTA']
const PRIORS  = ['todas', 'urgente', 'alta', 'media', 'baja']

// Kanban config
const COLUMNAS = [
  { estado: 'pendiente',   label: 'Pendiente',   color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
  { estado: 'asignada',    label: 'Asignada',    color: '#3B82F6', bg: 'rgba(59,130,246,0.08)' },
  { estado: 'en_progreso', label: 'En Progreso', color: '#E8721A', bg: 'rgba(232,114,26,0.08)' },
  { estado: 'cerrada',     label: 'Cerrada',     color: '#10B981', bg: 'rgba(16,185,129,0.08)' },
]
const SIGUIENTE  = { pendiente: 'asignada', asignada: 'en_progreso', en_progreso: 'cerrada' }
const LABEL_SIG  = { pendiente: 'Asignar', asignada: 'Iniciar', en_progreso: 'Cerrar' }
const PRIO_COLOR = { urgente: '#EF4444', alta: '#F59E0B', media: '#3B82F6', baja: '#546670' }

export default function OrdenesTrabajo() {
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)
  const [vista, setVista] = useState('lista')

  // Lista filters
  const [busqueda, setBusqueda]     = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroTipo, setFiltroTipo]     = useState('todos')
  const [filtroPrior, setFiltroPrior]   = useState('todas')

  // Kanban state
  const [advancing, setAdvancing] = useState(null)
  const [kanbanTipo, setKanbanTipo] = useState('todos')

  useEffect(() => { if (instalacion?.id) fetchOts() }, [instalacion?.id])

  async function fetchOts() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,prioridad,estado,presupuesto_estado,created_at,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
      .eq('instalacion_id', instalacion.id)
      .order('created_at', { ascending: false })
    setOts(data ?? [])
    setLoading(false)
  }

  // Lista filtered
  const filtradas = ots.filter(o => {
    if (filtroEstado !== 'todos' && o.estado !== filtroEstado) return false
    if (filtroTipo   !== 'todos' && o.tipo    !== filtroTipo)   return false
    if (filtroPrior  !== 'todas' && o.prioridad !== filtroPrior) return false
    if (busqueda && !o.titulo.toLowerCase().includes(busqueda.toLowerCase())) return false
    return true
  })

  // Kanban helpers
  function porEstado(estado) {
    let base = ots.filter(o => o.estado === estado && !['certificada','rechazada'].includes(o.estado))
    if (kanbanTipo !== 'todos') base = base.filter(o => o.tipo === kanbanTipo)
    const pOrder = { urgente: 0, alta: 1, media: 2, baja: 3 }
    return base.sort((a, b) => (pOrder[a.prioridad] ?? 2) - (pOrder[b.prioridad] ?? 2))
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

  function SelectFilter({ label, value, options, onChange }) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>{label}</span>
        <select value={value} onChange={e => onChange(e.target.value)} style={{
          background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)',
          color: 'var(--gray-300)', fontFamily: 'Inter', fontSize: '0.75rem',
          borderRadius: 6, padding: '0.35rem 0.6rem', cursor: 'pointer',
        }}>
          {options.map(o => (
            <option key={o} value={o}>
              {o === 'todos' || o === 'todas' ? 'Todos' : o.charAt(0).toUpperCase() + o.slice(1).replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>
    )
  }

  const activeOts = ots.filter(o => !['certificada','rechazada'].includes(o.estado))

  return (
    <Layout menuItems={MENU} fullPage={vista === 'kanban'}>

      {/* ── VISTA LISTA ── */}
      {vista === 'lista' && (
        <div style={{ padding: '2rem', maxWidth: 1300, margin: '0 auto' }}>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
            <div>
              <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
                Ordenes de Trabajo
              </h1>
              <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
                {instalacion?.nombre} · {filtradas.length} {filtradas.length === 1 ? 'orden' : 'ordenes'}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Toggle vista */}
              <div style={{ display: 'flex', background: 'var(--navy-700)', borderRadius: 8, padding: 3, border: '1px solid rgba(255,255,255,0.07)' }}>
                <button onClick={() => setVista('lista')} style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '0.35rem 0.75rem', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                  background: 'var(--orange-500)', color: '#fff',
                }}>
                  <List size={13} /> Lista
                </button>
                <button onClick={() => setVista('kanban')} style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '0.35rem 0.75rem', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                  background: 'transparent', color: 'var(--gray-400)',
                }}>
                  <LayoutDashboard size={13} /> Kanban
                </button>
              </div>
              <button className="prisma-btn-primary" onClick={() => navigate('/jefe/ordenes/nueva')}>
                <Plus size={15} /> Nueva OT
              </button>
            </div>
          </div>

          {/* Filtros */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
            background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 10, padding: '0.875rem 1.25rem', marginBottom: '1.25rem',
          }}>
            <Filter size={14} color="var(--gray-600)" />
            <SelectFilter label="Estado:" value={filtroEstado} options={ESTADOS} onChange={setFiltroEstado} />
            <SelectFilter label="Tipo:"   value={filtroTipo}   options={TIPOS}   onChange={setFiltroTipo} />
            <SelectFilter label="Prioridad:" value={filtroPrior} options={PRIORS} onChange={setFiltroPrior} />
            <div style={{ marginLeft: 'auto', position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-600)', pointerEvents: 'none' }} />
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar por título..."
                style={{
                  paddingLeft: 32, paddingRight: 12, paddingTop: 6, paddingBottom: 6,
                  background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem',
                  borderRadius: 8, width: 220, outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Tabla */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)' }}>
                    {['#', 'Tipo', 'Título', 'Sector', 'Asignado a', 'Prioridad', 'Estado', 'Fecha'].map(h => (
                      <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontFamily: 'Inter', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i}><td colSpan={8} style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ height: 13, background: 'var(--navy-700)', borderRadius: 4, animation: 'pulse-sk 1.4s ease infinite' }} />
                      </td></tr>
                    ))
                  ) : filtradas.length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: 'var(--gray-600)', fontFamily: 'Inter', fontSize: '0.85rem' }}>
                      {ots.length === 0 ? 'Sin ordenes registradas' : 'Sin resultados para los filtros seleccionados'}
                    </td></tr>
                  ) : filtradas.map(ot => {
                    const e = EST[ot.estado] ?? EST.pendiente
                    const p = PRI[ot.prioridad] ?? PRI.media
                    const fecha = new Date(ot.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })
                    return (
                      <tr
                        key={ot.id}
                        onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', cursor: 'pointer', transition: 'background 0.15s' }}
                        onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
                        onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '0.8rem 1rem', fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                          {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <Badge variant={ot.tipo === 'OTA' ? 'orange' : 'info'}>{ot.tipo}</Badge>
                        </td>
                        <td style={{ padding: '0.8rem 1rem', maxWidth: 280 }}>
                          <div style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ot.titulo}
                          </div>
                          {ot.tipo === 'OTA' && ot.presupuesto_estado === 'pendiente' && (
                            <div style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--yellow)', marginTop: 2 }}>
                              · Presupuesto pendiente aprobacion
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>
                          {ot.sectores?.nombre ?? '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                          {ot.profiles?.nombre ?? <span style={{ color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin asignar</span>}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}><Badge variant={p.v}>{p.l}</Badge></td>
                        <td style={{ padding: '0.8rem 1rem' }}><Badge variant={e.v}>{e.l}</Badge></td>
                        <td style={{ padding: '0.8rem 1rem', fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-700)', whiteSpace: 'nowrap' }}>{fecha}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── VISTA KANBAN ── */}
      {vista === 'kanban' && (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

          {/* Header kanban */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '1.25rem 1.75rem', borderBottom: '1px solid rgba(255,255,255,0.05)',
            background: 'var(--navy-900)', flexShrink: 0,
          }}>
            <div>
              <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: 2 }}>
                Ordenes de Trabajo
              </h1>
              <p style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                {instalacion?.nombre} · {activeOts.length} órdenes activas
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Filtro tipo */}
              {['todos','OT','OTA'].map(t => (
                <button key={t} onClick={() => setKanbanTipo(t)} style={{
                  padding: '0.35rem 0.875rem', borderRadius: 7, border: 'none', cursor: 'pointer',
                  fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                  background: kanbanTipo === t ? 'var(--orange-500)' : 'rgba(255,255,255,0.06)',
                  color: kanbanTipo === t ? '#fff' : 'var(--gray-400)',
                }}>{t === 'todos' ? 'Todos' : t}</button>
              ))}

              {/* Toggle vista */}
              <div style={{ display: 'flex', background: 'var(--navy-700)', borderRadius: 8, padding: 3, border: '1px solid rgba(255,255,255,0.07)' }}>
                <button onClick={() => setVista('lista')} style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '0.35rem 0.75rem', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                  background: 'transparent', color: 'var(--gray-400)',
                }}>
                  <List size={13} /> Lista
                </button>
                <button onClick={() => setVista('kanban')} style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '0.35rem 0.75rem', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                  background: 'var(--orange-500)', color: '#fff',
                }}>
                  <LayoutDashboard size={13} /> Kanban
                </button>
              </div>

              <button className="prisma-btn-primary" onClick={() => navigate('/jefe/ordenes/nueva')}>
                <Plus size={15} /> Nueva OT
              </button>
            </div>
          </div>

          {/* Tablero */}
          <div style={{ flex: 1, display: 'flex', gap: '1rem', padding: '1.25rem 1.75rem', overflowX: 'auto', overflowY: 'hidden' }}>
            {COLUMNAS.map(col => {
              const cards = porEstado(col.estado)
              return (
                <div key={col.estado} style={{ minWidth: 280, maxWidth: 320, flex: '0 0 280px', display: 'flex', flexDirection: 'column' }}>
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
                        border: '1px solid rgba(255,255,255,0.06)',
                        borderLeft: `3px solid ${PRIO_COLOR[ot.prioridad] ?? 'var(--gray-600)'}`,
                        borderRadius: 9, padding: '0.75rem', cursor: 'pointer', transition: 'border-color 0.15s',
                      }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                          <span style={{ fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                            {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                          </span>
                          <span style={{ fontFamily: 'Inter', fontSize: '0.62rem', fontWeight: 700, color: PRIO_COLOR[ot.prioridad] }}>
                            ● {ot.prioridad?.toUpperCase()}
                          </span>
                        </div>
                        <div
                          onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                          style={{ fontFamily: 'Inter', fontSize: '0.8rem', fontWeight: 500, color: 'var(--gray-200)', marginBottom: 6, lineHeight: 1.35 }}
                        >
                          {ot.titulo}
                        </div>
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
                        {SIGUIENTE[ot.estado] ? (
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
                        ) : (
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
      )}
    </Layout>
  )
}
