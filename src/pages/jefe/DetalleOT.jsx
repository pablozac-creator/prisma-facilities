import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, FileText, Map, ArrowLeft, User, AlertTriangle, Plus, Trash2, Printer, CalendarDays, BarChart2, TrendingUp, TrendingDown } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import EvidenciasOT from '../../components/EvidenciasOT'
import AdjuntosOT from '../../components/AdjuntosOT'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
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

const FLUJO = ['pendiente', 'asignada', 'en_progreso', 'cerrada', 'certificada']

const labelStyle = { fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 4 }
const valueStyle = { fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-200)' }

function Field({ label, children }) {
  return (
    <div>
      <span style={labelStyle}>{label}</span>
      <div style={valueStyle}>{children}</div>
    </div>
  )
}

export default function DetalleOT() {
  const { id } = useParams()
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [ot, setOt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tecnicos, setTecnicos] = useState([])
  const [jornadas, setJornadas] = useState([])

  // Asignar
  const [asignadoA, setAsignadoA] = useState('')
  const [savingAsig, setSavingAsig] = useState(false)

  // Estado
  const [savingEstado, setSavingEstado] = useState(false)

  // Presupuesto OTA
  const [presupMonto, setPresupMonto] = useState('')
  const [presupDesc, setPresupDesc] = useState('')
  const [savingPresup, setSavingPresup] = useState(false)

  // Nueva jornada
  const [jorFecha, setJorFecha] = useState(new Date().toISOString().split('T')[0])
  const [jorHoras, setJorHoras] = useState('')
  const [jorDesc, setJorDesc] = useState('')
  const [savingJor, setSavingJor] = useState(false)

  useEffect(() => { if (id) { fetchOt(); fetchJornadas() } }, [id])
  useEffect(() => { if (instalacion?.id) fetchTecnicos() }, [instalacion?.id])

  async function fetchOt() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        sectores(nombre,color),
        solicitante:profiles!ordenes_trabajo_solicitado_por_fkey(nombre),
        tecnico:profiles!ordenes_trabajo_asignado_a_fkey(nombre)
      `)
      .eq('id', id)
      .single()
    setOt(data)
    if (data?.asignado_a) setAsignadoA(data.asignado_a)
    if (data?.presupuesto_monto) setPresupMonto(String(data.presupuesto_monto))
    if (data?.presupuesto_descripcion) setPresupDesc(data.presupuesto_descripcion)
    setLoading(false)
  }

  async function fetchTecnicos() {
    const { data } = await supabase
      .from('profiles')
      .select('id, nombre')
      .eq('instalacion_id', instalacion.id)
      .eq('rol', 'tecnico')
    setTecnicos(data ?? [])
  }

  async function fetchJornadas() {
    const { data } = await supabase
      .from('jornadas')
      .select('id, fecha, horas, descripcion, profiles(nombre)')
      .eq('ot_id', id)
      .order('fecha', { ascending: false })
    setJornadas(data ?? [])
  }

  async function handleAsignar() {
    if (!asignadoA) return
    setSavingAsig(true)
    await supabase.from('ordenes_trabajo').update({
      asignado_a: asignadoA,
      estado: ot.estado === 'pendiente' ? 'asignada' : ot.estado,
    }).eq('id', id)
    await fetchOt()
    setSavingAsig(false)
  }

  async function handleEstado(nuevoEstado) {
    setSavingEstado(true)
    const updates = { estado: nuevoEstado }
    if (nuevoEstado === 'cerrada') updates.fecha_cierre = new Date().toISOString()
    if (nuevoEstado === 'certificada') { updates.certificado_por = profile.id; updates.fecha_certificacion = new Date().toISOString() }
    await supabase.from('ordenes_trabajo').update(updates).eq('id', id)
    await fetchOt()
    setSavingEstado(false)
  }

  async function handlePresupuesto(e) {
    e.preventDefault()
    setSavingPresup(true)
    await supabase.from('ordenes_trabajo').update({
      presupuesto_monto: parseFloat(presupMonto) || null,
      presupuesto_descripcion: presupDesc,
    }).eq('id', id)
    await fetchOt()
    setSavingPresup(false)
  }

  async function handleJornada(e) {
    e.preventDefault()
    if (!jorHoras) return
    setSavingJor(true)
    await supabase.from('jornadas').insert({
      ot_id: id,
      tecnico_id: profile.id,
      instalacion_id: instalacion.id,
      fecha: jorFecha,
      horas: parseFloat(jorHoras),
      descripcion: jorDesc || null,
    })
    setJorHoras('')
    setJorDesc('')
    await fetchJornadas()
    setSavingJor(false)
  }

  async function eliminarJornada(jorId) {
    await supabase.from('jornadas').delete().eq('id', jorId)
    setJornadas(prev => prev.filter(j => j.id !== jorId))
  }

  if (loading) {
    return (
      <Layout menuItems={MENU}>
        <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ height: 40, background: 'var(--navy-800)', borderRadius: 8, marginBottom: 12, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))}
        </div>
      </Layout>
    )
  }

  if (!ot) {
    return (
      <Layout menuItems={MENU}>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-600)', fontFamily: 'Inter' }}>
          Orden no encontrada. <button onClick={() => navigate('/jefe/ordenes')} style={{ color: 'var(--orange-500)', background: 'none', border: 'none', cursor: 'pointer' }}>Volver</button>
        </div>
      </Layout>
    )
  }

  const e = EST[ot.estado] ?? EST.pendiente
  const p = PRI[ot.prioridad] ?? PRI.media
  const idxFlujo = FLUJO.indexOf(ot.estado)
  const totalHoras = jornadas.reduce((acc, j) => acc + Number(j.horas), 0)

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 960, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '1.75rem' }}>
          <button
            onClick={() => navigate('/jefe/ordenes')}
            style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter', fontSize: '0.8rem', marginBottom: 16 }}
          >
            <ArrowLeft size={15} /> Ordenes de Trabajo
          </button>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span style={{ fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--orange-500)' }}>
                  {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                </span>
                <Badge variant={ot.tipo === 'OTA' ? 'orange' : 'info'}>{ot.tipo}</Badge>
                <Badge variant={p.v}>{p.l}</Badge>
                <Badge variant={e.v}>{e.l}</Badge>
              </div>
              <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.25rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>{ot.titulo}</h1>
              <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
                {ot.sectores?.nombre ?? 'Sin sector'} · Solicitada por {ot.solicitante?.nombre ?? '—'}
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="no-print"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.55rem 1rem', borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'transparent', color: 'var(--gray-400)',
                fontFamily: 'Inter', fontSize: '0.8rem', cursor: 'pointer',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--orange-500)'; e.currentTarget.style.borderColor = 'rgba(232,114,26,0.3)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--gray-400)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)' }}
            >
              <Printer size={15} /> Imprimir / PDF
            </button>
          </div>
        </div>

        {/* Flujo visual */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto' }}>
          {FLUJO.map((s, i) => {
            const past   = i <= idxFlujo
            const active = i === idxFlujo
            const label  = EST[s]?.l ?? s
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 80 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: active ? 'var(--orange-500)' : past ? 'rgba(232,114,26,0.25)' : 'var(--navy-700)',
                    border: `2px solid ${active ? 'var(--orange-500)' : past ? 'rgba(232,114,26,0.4)' : 'rgba(255,255,255,0.07)'}`,
                    fontSize: 11, fontWeight: 700, color: active ? '#fff' : past ? 'var(--orange-400)' : 'var(--gray-700)',
                    fontFamily: 'Montserrat',
                  }}>
                    {i + 1}
                  </div>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.65rem', color: active ? 'var(--orange-400)' : past ? 'var(--gray-500)' : 'var(--gray-700)', marginTop: 4, whiteSpace: 'nowrap' }}>
                    {label}
                  </span>
                </div>
                {i < FLUJO.length - 1 && (
                  <div style={{ height: 2, flex: 1, background: i < idxFlujo ? 'rgba(232,114,26,0.3)' : 'rgba(255,255,255,0.05)', margin: '0 4px', marginBottom: 18 }} />
                )}
              </div>
            )
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.25rem' }}>

          {/* Columna principal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            {/* Datos */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <Field label="Descripción">
                <span style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{ot.descripcion ?? '—'}</span>
              </Field>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <Field label="Sector">{ot.sectores?.nombre ?? '—'}</Field>
                <Field label="Asignado a">{ot.tecnico?.nombre ?? <span style={{ color: 'var(--gray-600)', fontStyle: 'italic' }}>Sin asignar</span>}</Field>
                <Field label="Fecha solicitud">
                  {new Date(ot.fecha_solicitud).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </Field>
                {ot.fecha_cierre && <Field label="Fecha cierre">{new Date(ot.fecha_cierre).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}</Field>}
              </div>
            </div>

            {/* OTA Presupuesto */}
            {ot.tipo === 'OTA' && (
              <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(232,114,26,0.2)', borderRadius: 12, padding: '1.5rem' }}>
                <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--orange-400)', marginBottom: '1rem' }}>
                  Presupuesto OTA
                  {ot.presupuesto_estado && <Badge variant={ot.presupuesto_estado === 'aprobado' ? 'success' : ot.presupuesto_estado === 'rechazado' ? 'danger' : 'warning'} style={{ marginLeft: 8 }}>
                    {ot.presupuesto_estado.charAt(0).toUpperCase() + ot.presupuesto_estado.slice(1)}
                  </Badge>}
                </h3>
                <form onSubmit={handlePresupuesto} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div>
                    <label style={labelStyle}>Monto estimado (ARS)</label>
                    <input
                      type="number" min="0" step="0.01"
                      value={presupMonto}
                      onChange={e => setPresupMonto(e.target.value)}
                      placeholder="0.00"
                      disabled={ot.presupuesto_estado === 'aprobado'}
                      style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.85rem', borderRadius: 8, padding: '0.55rem 0.875rem', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Detalle del presupuesto</label>
                    <textarea
                      value={presupDesc}
                      onChange={e => setPresupDesc(e.target.value)}
                      placeholder="Materiales, mano de obra, plazos..."
                      disabled={ot.presupuesto_estado === 'aprobado'}
                      style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.55rem 0.875rem', outline: 'none', minHeight: 80, resize: 'vertical' }}
                    />
                  </div>
                  {ot.presupuesto_estado !== 'aprobado' && (
                    <button type="submit" className="prisma-btn-primary" disabled={savingPresup} style={{ alignSelf: 'flex-start' }}>
                      {savingPresup ? 'Guardando...' : 'Guardar presupuesto'}
                    </button>
                  )}
                </form>
              </div>
            )}

            {/* KPI HH — solo si hay horas estimadas o reales */}
            {(ot.horas_estimadas || totalHoras > 0) && (
              <div style={{
                background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 12, padding: '1.25rem',
                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem',
              }}>
                {[
                  { label: 'HH Estimadas', value: ot.horas_estimadas ? `${ot.horas_estimadas}h` : '—', color: 'var(--blue)' },
                  { label: 'HH Reales', value: totalHoras > 0 ? `${totalHoras}h` : '—', color: 'var(--orange-400)' },
                  (() => {
                    if (!ot.horas_estimadas || totalHoras === 0) return { label: 'Desvío', value: '—', color: 'var(--gray-600)' }
                    const desv = ((totalHoras - ot.horas_estimadas) / ot.horas_estimadas * 100).toFixed(0)
                    const pos = Number(desv) > 0
                    return {
                      label: 'Desvío HH',
                      value: `${pos ? '+' : ''}${desv}%`,
                      color: pos ? 'var(--red)' : 'var(--green)',
                      icon: pos ? TrendingUp : TrendingDown,
                    }
                  })(),
                ].map(kpi => (
                  <div key={kpi.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
                      {kpi.label}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      {kpi.icon && <kpi.icon size={14} color={kpi.color} />}
                      <span style={{ fontFamily: 'Montserrat', fontSize: '1.1rem', fontWeight: 800, color: kpi.color }}>
                        {kpi.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Fotos */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem' }}>
              <EvidenciasOT otId={id} />
            </div>

            {/* Adjuntos */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem' }}>
              <AdjuntosOT otId={id} />
            </div>

            {/* Jornadas */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)' }}>Jornadas de Trabajo</h3>
                <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>Total: <strong style={{ color: 'var(--orange-400)' }}>{totalHoras}hs</strong></span>
              </div>

              {/* Form nueva jornada */}
              <form onSubmit={handleJornada} style={{ display: 'grid', gridTemplateColumns: '140px 80px 1fr auto', gap: 8, marginBottom: '1rem', alignItems: 'end' }}>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Fecha</label>
                  <input type="date" value={jorFecha} onChange={e => setJorFecha(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Horas</label>
                  <input type="number" min="0.5" max="24" step="0.5" value={jorHoras} onChange={e => setJorHoras(e.target.value)} placeholder="8"
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Descripción</label>
                  <input value={jorDesc} onChange={e => setJorDesc(e.target.value)} placeholder="Tareas realizadas..."
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <button type="submit" disabled={savingJor || !jorHoras} className="prisma-btn-primary" style={{ height: 36, padding: '0 14px', whiteSpace: 'nowrap' }}>
                  <Plus size={14} />
                </button>
              </form>

              {/* Lista jornadas */}
              {jornadas.length === 0 ? (
                <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin jornadas registradas</p>
              ) : jornadas.map(j => (
                <div key={j.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.6rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', width: 80, flexShrink: 0 }}>
                    {new Date(j.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                  </span>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--orange-400)', width: 40 }}>{j.horas}hs</span>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)', flex: 1 }}>{j.descripcion ?? '—'}</span>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-700)' }}>{j.profiles?.nombre}</span>
                  <button onClick={() => eliminarJornada(j.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--gray-700)', cursor: 'pointer', padding: 4 }}
                    onMouseEnter={ev => ev.currentTarget.style.color = 'var(--red)'}
                    onMouseLeave={ev => ev.currentTarget.style.color = 'var(--gray-700)'}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Columna lateral — acciones */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Asignar técnico */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-300)', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={14} /> Asignar Técnico
              </h3>
              <select
                value={asignadoA}
                onChange={e => setAsignadoA(e.target.value)}
                style={{ width: '100%', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.55rem 0.75rem', marginBottom: 10, cursor: 'pointer', outline: 'none' }}
              >
                <option value="">— Sin asignar —</option>
                {tecnicos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
              <button
                onClick={handleAsignar}
                disabled={savingAsig || !asignadoA}
                className="prisma-btn-primary"
                style={{ width: '100%' }}
              >
                {savingAsig ? 'Guardando...' : 'Confirmar asignacion'}
              </button>
            </div>

            {/* Cambiar estado */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-300)', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={14} /> Cambiar Estado
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {FLUJO.filter(s => s !== ot.estado).map(s => {
                  const target = EST[s]
                  return (
                    <button
                      key={s}
                      onClick={() => handleEstado(s)}
                      disabled={savingEstado}
                      style={{
                        padding: '0.55rem 0.875rem', borderRadius: 8,
                        border: '1px solid rgba(255,255,255,0.08)',
                        background: 'var(--navy-700)',
                        color: 'var(--gray-300)', fontFamily: 'Inter', fontSize: '0.8rem',
                        cursor: 'pointer', textAlign: 'left',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                      onMouseLeave={ev => ev.currentTarget.style.background = 'var(--navy-700)'}
                    >
                      → {target?.l}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Info adicional */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Field label="Tipo"><Badge variant={ot.tipo === 'OTA' ? 'orange' : 'info'}>{ot.tipo}</Badge></Field>
              <Field label="Prioridad"><Badge variant={p.v}>{p.l}</Badge></Field>
              <Field label="Estado"><Badge variant={e.v}>{e.l}</Badge></Field>
              {ot.semana_programada && (
                <Field label="Semana programada">
                  {new Date(ot.semana_programada + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </Field>
              )}
            </div>

          </div>
        </div>
      </div>
    </Layout>
  )
}
