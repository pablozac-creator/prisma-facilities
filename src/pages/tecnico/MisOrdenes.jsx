import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, ArrowRight } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/tecnico',              label: 'Dashboard',    icon: ClipboardList },
  { path: '/tecnico/mis-ordenes',  label: 'Mis Ordenes',  icon: ClipboardList },
  { path: '/tecnico/jornadas',     label: 'Mis Jornadas', icon: Clock },
]

const EST = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Progreso' },
  cerrada:     { v: 'success', l: 'Cerrada' },
  certificada: { v: 'success', l: 'Certificada' },
}
const PRI = {
  baja:    { v: 'neutral', l: 'Baja',    border: '#6B7280' },
  media:   { v: 'info',    l: 'Media',   border: '#3B82F6' },
  alta:    { v: 'warning', l: 'Alta',    border: '#F59E0B' },
  urgente: { v: 'danger',  l: 'Urgente', border: '#EF4444' },
}

export default function MisOrdenes() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [ordenes, setOrdenes] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtro, setFiltro] = useState('activas')

  useEffect(() => { if (profile?.id) fetchOrdenes() }, [profile?.id])

  async function fetchOrdenes() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,descripcion,prioridad,estado,fecha_inicio,sectores(nombre)')
      .eq('asignado_a', profile.id)
      .order('created_at', { ascending: false })
    setOrdenes(data ?? [])
    setLoading(false)
  }

  const activas  = ordenes.filter(o => ['asignada','en_progreso'].includes(o.estado))
  const pendient = ordenes.filter(o => o.estado === 'pendiente')
  const cerradas = ordenes.filter(o => ['cerrada','certificada'].includes(o.estado))
  const lista = filtro === 'activas' ? activas : filtro === 'pendientes' ? pendient : cerradas

  const tabBtn = (key, label, count) => (
    <button
      onClick={() => setFiltro(key)}
      style={{
        padding: '0.5rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer',
        fontFamily: 'Inter', fontSize: '0.8rem', fontWeight: filtro === key ? 700 : 400,
        background: filtro === key ? 'var(--orange-500)' : 'var(--navy-700)',
        color: filtro === key ? '#fff' : 'var(--gray-500)',
      }}
    >
      {label} {count > 0 && <span style={{ marginLeft: 4, background: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: '1px 6px', fontSize: '0.7rem' }}>{count}</span>}
    </button>
  )

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Mis Ordenes
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
          {instalacion?.nombre} · {profile?.nombre}
        </p>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem' }}>
          {tabBtn('activas', 'Activas', activas.length)}
          {tabBtn('pendientes', 'Pendientes', pendient.length)}
          {tabBtn('cerradas', 'Cerradas', cerradas.length)}
        </div>

        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 110, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 10, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : lista.length === 0 ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '3rem', textAlign: 'center' }}>
            <CheckCircle size={36} color="var(--gray-700)" style={{ marginBottom: 12 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
              {filtro === 'activas' ? 'No tenés ordenes activas en este momento' : `Sin ordenes ${filtro}`}
            </p>
          </div>
        ) : lista.map(ot => {
          const e = EST[ot.estado] ?? EST.asignada
          const p = PRI[ot.prioridad] ?? PRI.media
          return (
            <div
              key={ot.id}
              onClick={() => navigate(`/tecnico/mis-ordenes/${ot.id}/cerrar`)}
              style={{
                background: 'var(--navy-800)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderLeft: `3px solid ${p.border}`,
                borderRadius: 12, padding: '1.25rem', marginBottom: 10,
                cursor: 'pointer', transition: 'background 0.15s',
                display: 'flex', alignItems: 'center', gap: '1rem',
              }}
              onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
              onMouseLeave={ev => ev.currentTarget.style.background = 'var(--navy-800)'}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                    {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                  </span>
                  <Badge variant={p.v}>{p.l}</Badge>
                  <Badge variant={e.v}>{e.l}</Badge>
                </div>
                <h3 style={{ fontFamily: 'Inter', fontSize: '0.9rem', fontWeight: 600, color: 'var(--gray-200)', marginBottom: 4 }}>{ot.titulo}</h3>
                <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-600)', margin: 0 }}>
                  {ot.sectores?.nombre ?? 'Sin sector'}{ot.descripcion && ` · ${ot.descripcion.slice(0, 80)}${ot.descripcion.length > 80 ? '...' : ''}`}
                </p>
              </div>
              <ArrowRight size={18} color="var(--gray-700)" />
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
