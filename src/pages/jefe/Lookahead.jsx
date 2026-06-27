import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList, Clock, CheckCircle, FileText, Map,
  LayoutDashboard, CalendarDays, X, Calendar,
} from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { useInstalacion } from '../../context/InstalacionContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/jefe',                 label: 'Dashboard',       icon: ClipboardList },
  { path: '/jefe/ordenes',         label: 'Ordenes',         icon: FileText },
  { path: '/jefe/lookahead',       label: 'Lookahead 15d',   icon: CalendarDays },
  { path: '/jefe/jornadas',        label: 'Jornadas',        icon: Clock },
  { path: '/jefe/informe-semanal', label: 'Informes',        icon: FileText },
  { path: '/jefe/certificaciones', label: 'Certificaciones', icon: CheckCircle },
  { path: '/jefe/plano',           label: 'Plano',           icon: Map },
]

const DIAS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES_ES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

const PRIO_COLOR = { urgente: '#EF4444', alta: '#F59E0B', media: '#3B82F6', baja: '#546670' }
const PRIO_V     = { urgente: 'danger', alta: 'warning', media: 'info', baja: 'neutral' }
const EST_V      = { pendiente:'warning', asignada:'info', en_progreso:'orange', cerrada:'success' }
const EST_L      = { pendiente:'Pendiente', asignada:'Asignada', en_progreso:'En Progreso', cerrada:'Cerrada' }

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}
function isoDate(d) { return d.toISOString().split('T')[0] }
function formatDia(d) { return `${DIAS_ES[d.getDay()]} ${String(d.getDate()).padStart(2,'0')}/${MESES_ES[d.getMonth()]}` }

export default function Lookahead() {
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()

  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)
  const [programando, setProgramando] = useState(null)
  const [fechaSel, setFechaSel] = useState('')
  const [saving, setSaving] = useState(false)

  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  const dias = Array.from({ length: 15 }, (_, i) => addDays(hoy, i))

  useEffect(() => { if (instalacion?.id) fetchOts() }, [instalacion?.id])

  async function fetchOts() {
    setLoading(true)
    const desde = isoDate(hoy)
    const hasta = isoDate(addDays(hoy, 16))

    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,prioridad,estado,fecha_programada,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
      .eq('instalacion_id', instalacion.id)
      .not('estado', 'in', '("cerrada","certificada","rechazada")')
      .order('prioridad', { ascending: true })
    setOts(data ?? [])
    setLoading(false)
  }

  async function guardarFecha(ot) {
    if (!fechaSel) return
    setSaving(true)
    await supabase.from('ordenes_trabajo').update({ fecha_programada: fechaSel }).eq('id', ot.id)
    setOts(prev => prev.map(o => o.id === ot.id ? { ...o, fecha_programada: fechaSel } : o))
    setProgramando(null)
    setFechaSel('')
    setSaving(false)
  }

  async function quitarFecha(ot) {
    await supabase.from('ordenes_trabajo').update({ fecha_programada: null }).eq('id', ot.id)
    setOts(prev => prev.map(o => o.id === ot.id ? { ...o, fecha_programada: null } : o))
  }

  const otsDelDia = (fecha) => ots.filter(o => o.fecha_programada === isoDate(fecha))
  const sinFecha   = ots.filter(o => !o.fecha_programada)

  // Agrupar días en semanas
  const semanas = []
  for (let i = 0; i < dias.length; i += 7) semanas.push(dias.slice(i, i + 7))

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '1.5rem 1.75rem', maxWidth: 1200, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Lookahead — 15 días
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · {formatDia(hoy)} → {formatDia(dias[14])}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>
              {sinFecha.length} sin programar · {ots.length - sinFecha.length} programadas
            </span>
          </div>
        </div>

        {/* Grilla por semanas */}
        {semanas.map((semana, si) => {
          const etiqueta = si === 0 ? 'Esta semana' : si === 1 ? 'Próxima semana' : `Semana ${si + 1}`
          return (
            <div key={si} style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontFamily: 'Montserrat', fontSize: '0.7rem', fontWeight: 700, color: 'var(--gray-600)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                {etiqueta}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${semana.length}, 1fr)`, gap: 8 }}>
                {semana.map(dia => {
                  const esHoy = isoDate(dia) === isoDate(hoy)
                  const cards = otsDelDia(dia)
                  return (
                    <div key={isoDate(dia)} style={{
                      background: esHoy ? 'rgba(232,114,26,0.07)' : 'var(--navy-800)',
                      border: esHoy ? '1px solid rgba(232,114,26,0.3)' : '1px solid rgba(255,255,255,0.06)',
                      borderRadius: 10, padding: '0.6rem',
                      minHeight: 110,
                    }}>
                      {/* Fecha */}
                      <div style={{ fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: esHoy ? 'var(--orange-500)' : 'var(--gray-400)', marginBottom: 6 }}>
                        {formatDia(dia)}
                        {esHoy && <span style={{ marginLeft: 4, fontSize: '0.55rem', background: 'var(--orange-500)', color: '#fff', borderRadius: 3, padding: '1px 4px' }}>HOY</span>}
                      </div>

                      {/* OTs del día */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {cards.map(ot => (
                          <div key={ot.id} style={{
                            background: 'var(--navy-700)',
                            border: `1px solid rgba(255,255,255,0.06)`,
                            borderLeft: `3px solid ${PRIO_COLOR[ot.prioridad]}`,
                            borderRadius: 6, padding: '4px 6px',
                            cursor: 'pointer', position: 'relative',
                          }}>
                            <div
                              onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                              style={{ fontFamily: 'Inter', fontSize: '0.67rem', color: 'var(--gray-200)', lineHeight: 1.3 }}
                            >
                              <span style={{ fontWeight: 700, color: 'var(--gray-600)', fontSize: '0.6rem' }}>{ot.tipo}-{String(ot.numero).padStart(4,'0')} </span>
                              {ot.titulo?.length > 30 ? ot.titulo.slice(0, 30) + '…' : ot.titulo}
                            </div>
                            {ot.profiles?.nombre && (
                              <div style={{ fontFamily: 'Inter', fontSize: '0.6rem', color: 'var(--gray-600)', marginTop: 2 }}>
                                👤 {ot.profiles.nombre.split(' ')[0]}
                              </div>
                            )}
                            <button
                              onClick={() => quitarFecha(ot)}
                              title="Quitar del día"
                              style={{ position: 'absolute', top: 3, right: 3, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-600)', padding: 1, lineHeight: 1 }}
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}

                        {/* Área drop vacía */}
                        {cards.length === 0 && (
                          <div style={{ border: '1px dashed rgba(255,255,255,0.06)', borderRadius: 6, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontFamily: 'Inter', fontSize: '0.6rem', color: 'var(--gray-700)' }}>—</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Panel sin programar */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
          <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-400)', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={15} /> Sin programar ({sinFecha.length})
          </h3>

          {loading ? (
            <div style={{ height: 80, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ) : sinFecha.length === 0 ? (
            <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>
              Todas las órdenes activas tienen fecha programada.
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {sinFecha.map(ot => (
                <div key={ot.id} style={{
                  background: 'var(--navy-700)', border: `1px solid rgba(255,255,255,0.06)`,
                  borderLeft: `3px solid ${PRIO_COLOR[ot.prioridad]}`,
                  borderRadius: 8, padding: '0.6rem 0.875rem',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <div>
                    <div style={{ fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: 2 }}>
                      {ot.tipo}-{String(ot.numero).padStart(4,'0')}
                    </div>
                    <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-200)' }}>
                      {ot.titulo?.length > 35 ? ot.titulo.slice(0, 35) + '…' : ot.titulo}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                      <Badge variant={PRIO_V[ot.prioridad]}>{ot.prioridad}</Badge>
                      <Badge variant={EST_V[ot.estado]}>{EST_L[ot.estado]}</Badge>
                      {ot.sectores?.nombre && <span style={{ fontFamily: 'Inter', fontSize: '0.65rem', color: 'var(--gray-600)' }}>{ot.sectores.nombre}</span>}
                    </div>
                  </div>

                  {/* Programar */}
                  {programando?.id === ot.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="date"
                        value={fechaSel}
                        min={isoDate(hoy)}
                        max={isoDate(addDays(hoy, 14))}
                        onChange={e => setFechaSel(e.target.value)}
                        style={{ background: 'var(--navy-600)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.72rem', borderRadius: 6, padding: '0.3rem 0.5rem', outline: 'none' }}
                      />
                      <button
                        onClick={() => guardarFecha(ot)}
                        disabled={saving || !fechaSel}
                        style={{ padding: '0.3rem 0.7rem', background: 'var(--orange-500)', border: 'none', borderRadius: 6, color: '#fff', fontFamily: 'Inter', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {saving ? '…' : 'OK'}
                      </button>
                      <button
                        onClick={() => { setProgramando(null); setFechaSel('') }}
                        style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer' }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setProgramando(ot); setFechaSel('') }}
                      style={{
                        padding: '0.3rem 0.75rem', background: 'rgba(232,114,26,0.1)',
                        border: '1px solid rgba(232,114,26,0.25)', borderRadius: 7,
                        color: 'var(--orange-500)', fontFamily: 'Inter', fontSize: '0.7rem', fontWeight: 600,
                        cursor: 'pointer', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 5,
                      }}
                    >
                      <CalendarDays size={12} /> Programar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
