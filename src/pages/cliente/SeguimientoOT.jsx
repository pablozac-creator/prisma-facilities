import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, Search, Filter, ChevronDown, ChevronUp, Camera } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import EvidenciasOT from '../../components/EvidenciasOT'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const MENU_RESP = [
  { path: '/cliente',               label: 'Dashboard',           icon: ClipboardList },
  { path: '/cliente/seguimiento',   label: 'Seguimiento OTs',     icon: FileCheck },
  { path: '/cliente/solicitar-ot',  label: 'Solicitar OT',        icon: Plus },
  { path: '/cliente/solicitar-ota', label: 'Solicitar OTA',       icon: Plus },
  { path: '/cliente/programacion',  label: 'Programacion Semanal',icon: CalendarDays },
  { path: '/cliente/aprobacion-ota',label: 'Aprobar OTAs',        icon: CheckCircle },
  { path: '/cliente/certificaciones',label: 'Certificaciones',    icon: FileCheck },
]
const MENU_GER = [
  { path: '/cliente',               label: 'Dashboard',        icon: ClipboardList },
  { path: '/cliente/seguimiento',   label: 'Seguimiento OTs',  icon: FileCheck },
  { path: '/cliente/solicitar-ota', label: 'Solicitar OTA',    icon: Plus },
  { path: '/cliente/certificaciones',label: 'Certificaciones', icon: FileCheck },
]

const EST = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Progreso' },
  cerrada:     { v: 'success', l: 'Cerrada' },
  certificada: { v: 'success', l: 'Certificada' },
  rechazada:   { v: 'danger',  l: 'Rechazada' },
}

const ESTADOS = ['todos', 'pendiente', 'asignada', 'en_progreso', 'cerrada', 'certificada']
const TIPOS   = ['todos', 'OT', 'OTA']

// Barra de progreso visual por estado
function BarraEstado({ estado }) {
  const pasos = ['pendiente', 'asignada', 'en_progreso', 'cerrada', 'certificada']
  const idx = pasos.indexOf(estado)
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
      {pasos.map((p, i) => (
        <div key={p} style={{
          height: 4, flex: 1, borderRadius: 2,
          background: i <= idx
            ? (estado === 'certificada' ? '#10B981' : i < idx ? 'rgba(232,114,26,0.4)' : 'var(--orange-500)')
            : 'rgba(255,255,255,0.07)',
        }} />
      ))}
    </div>
  )
}

export default function SeguimientoOT() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [expandido, setExpandido] = useState(null)

  const esResp = ['cliente_responsable', 'admin'].includes(profile?.rol)
  const menu = esResp ? MENU_RESP : MENU_GER

  useEffect(() => { if (instalacion?.id) fetchOts() }, [instalacion?.id])

  async function fetchOts() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,prioridad,estado,presupuesto_estado,created_at,fecha_cierre,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
      .eq('instalacion_id', instalacion.id)
      .order('created_at', { ascending: false })
    setOts(data ?? [])
    setLoading(false)
  }

  const filtradas = ots.filter(o => {
    if (filtroEstado !== 'todos' && o.estado !== filtroEstado) return false
    if (filtroTipo   !== 'todos' && o.tipo   !== filtroTipo)   return false
    if (busqueda && !o.titulo.toLowerCase().includes(busqueda.toLowerCase())) return false
    return true
  })

  return (
    <Layout menuItems={menu}>
      <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Seguimiento de Ordenes
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · {filtradas.length} ordenes
            </p>
          </div>
          {esResp && (
            <button className="prisma-btn-primary" onClick={() => navigate('/cliente/solicitar-ot')}>
              <Plus size={14} /> Solicitar OT
            </button>
          )}
        </div>

        {/* Filtros */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
          background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 10, padding: '0.875rem 1.25rem', marginBottom: '1.25rem',
        }}>
          <Filter size={14} color="var(--gray-600)" />
          {[
            { label: 'Estado:', value: filtroEstado, options: ESTADOS, set: setFiltroEstado },
            { label: 'Tipo:',   value: filtroTipo,   options: TIPOS,   set: setFiltroTipo },
          ].map(({ label, value, options, set }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>{label}</span>
              <select value={value} onChange={e => set(e.target.value)}
                style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-300)', fontFamily: 'Inter', fontSize: '0.75rem', borderRadius: 6, padding: '0.35rem 0.6rem', cursor: 'pointer' }}>
                {options.map(o => <option key={o} value={o}>{o === 'todos' ? 'Todos' : o.charAt(0).toUpperCase() + o.slice(1).replace('_', ' ')}</option>)}
              </select>
            </div>
          ))}
          <div style={{ marginLeft: 'auto', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-600)', pointerEvents: 'none' }} />
            <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar..."
              style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 6, paddingBottom: 6, background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, width: 200, outline: 'none' }} />
          </div>
        </div>

        {/* Lista de OTs */}
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ height: 90, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 10, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : filtradas.length === 0 ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '3rem', textAlign: 'center' }}>
            <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
              {ots.length === 0 ? 'Sin ordenes registradas' : 'Sin resultados para los filtros seleccionados'}
            </p>
          </div>
        ) : filtradas.map(ot => {
          const e = EST[ot.estado] ?? EST.pendiente
          const fecha = new Date(ot.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
          const abierto = expandido === ot.id
          return (
            <div key={ot.id} style={{
              background: 'var(--navy-800)', border: `1px solid ${abierto ? 'rgba(232,114,26,0.25)' : 'rgba(255,255,255,0.06)'}`,
              borderRadius: 12, marginBottom: 8, overflow: 'hidden',
              transition: 'border-color 0.2s',
            }}>
              {/* Cabecera clickeable */}
              <div
                style={{ padding: '1.125rem 1.5rem', cursor: 'pointer' }}
                onClick={() => setExpandido(abierto ? null : ot.id)}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                        {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                      </span>
                      <Badge variant={ot.tipo === 'OTA' ? 'orange' : 'info'}>{ot.tipo}</Badge>
                      <Badge variant={e.v}>{e.l}</Badge>
                    </div>
                    <div style={{ fontFamily: 'Inter', fontSize: '0.88rem', color: 'var(--gray-200)', marginBottom: 3 }}>{ot.titulo}</div>
                    <div style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                      {ot.sectores?.nombre ?? '—'}
                      {ot.profiles?.nombre && <> · Técnico: <span style={{ color: 'var(--gray-500)' }}>{ot.profiles.nombre}</span></>}
                      <> · Solicitada {fecha}</>
                    </div>
                    {ot.tipo === 'OTA' && ot.presupuesto_estado === 'pendiente' && esResp && (
                      <div style={{ marginTop: 5 }} onClick={ev => { ev.stopPropagation(); navigate('/cliente/aprobacion-ota') }}>
                        <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--yellow)', cursor: 'pointer', textDecoration: 'underline' }}>
                          ⚠ Presupuesto pendiente de aprobacion →
                        </span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>
                      <Camera size={12} /> Fotos
                    </span>
                    {abierto ? <ChevronUp size={15} color="var(--orange-500)" /> : <ChevronDown size={15} color="var(--gray-600)" />}
                  </div>
                </div>
                <BarraEstado estado={ot.estado} />
              </div>

              {/* Panel de fotos expandible */}
              {abierto && (
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '1.25rem 1.5rem', background: 'rgba(0,0,0,0.15)' }}>
                  <EvidenciasOT otId={ot.id} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
