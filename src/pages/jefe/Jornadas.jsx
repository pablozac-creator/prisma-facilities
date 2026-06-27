import { useEffect, useState } from 'react'
import { ClipboardList, Clock, CheckCircle, FileText, Map, Calendar, Users , LayoutDashboard, CalendarDays, BarChart2 } from 'lucide-react'
import Layout from '../../components/Layout'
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

export default function Jornadas() {
  const { instalacion } = useInstalacion()
  const [jornadas, setJornadas] = useState([])
  const [tecnicos, setTecnicos] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtroTecnico, setFiltroTecnico] = useState('todos')
  const [filtroPeriodo, setFiltroPeriodo] = useState('mes')

  useEffect(() => { if (instalacion?.id) { fetchJornadas(); fetchTecnicos() } }, [instalacion?.id, filtroTecnico, filtroPeriodo])

  async function fetchTecnicos() {
    const { data } = await supabase
      .from('profiles')
      .select('id, nombre')
      .eq('instalacion_id', instalacion.id)
      .eq('rol', 'tecnico')
    setTecnicos(data ?? [])
  }

  async function fetchJornadas() {
    setLoading(true)
    let query = supabase
      .from('jornadas')
      .select('id, fecha, horas, descripcion, tecnico_id, ot_id, profiles(nombre), ordenes_trabajo(tipo, numero, titulo)')
      .eq('instalacion_id', instalacion.id)
      .order('fecha', { ascending: false })

    if (filtroTecnico !== 'todos') query = query.eq('tecnico_id', filtroTecnico)

    const now = new Date()
    if (filtroPeriodo === 'semana') {
      const lunes = new Date(now)
      lunes.setDate(now.getDate() - now.getDay() + 1)
      query = query.gte('fecha', lunes.toISOString().split('T')[0])
    } else if (filtroPeriodo === 'mes') {
      const primeroDeMes = new Date(now.getFullYear(), now.getMonth(), 1)
      query = query.gte('fecha', primeroDeMes.toISOString().split('T')[0])
    }

    const { data } = await query.limit(200)
    setJornadas(data ?? [])
    setLoading(false)
  }

  const totalHoras = jornadas.reduce((acc, j) => acc + Number(j.horas), 0)

  // Agrupar por técnico
  const porTecnico = {}
  jornadas.forEach(j => {
    const nom = j.profiles?.nombre ?? 'Sin nombre'
    if (!porTecnico[nom]) porTecnico[nom] = { horas: 0, jornadas: [] }
    porTecnico[nom].horas += Number(j.horas)
    porTecnico[nom].jornadas.push(j)
  })

  const selectStyle = { background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-300)', fontFamily: 'Inter', fontSize: '0.75rem', borderRadius: 6, padding: '0.35rem 0.6rem', cursor: 'pointer' }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>Jornadas</h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · <strong style={{ color: 'var(--orange-400)' }}>{totalHoras}hs</strong> en el período
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select value={filtroPeriodo} onChange={e => setFiltroPeriodo(e.target.value)} style={selectStyle}>
              <option value="semana">Esta semana</option>
              <option value="mes">Este mes</option>
              <option value="todo">Todo</option>
            </select>
            <select value={filtroTecnico} onChange={e => setFiltroTecnico(e.target.value)} style={selectStyle}>
              <option value="todos">Todos los técnicos</option>
              {tecnicos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </div>
        </div>

        {/* Resumen por técnico */}
        {Object.keys(porTecnico).length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.875rem', marginBottom: '1.5rem' }}>
            {Object.entries(porTecnico).map(([nombre, data]) => (
              <div key={nombre} style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(232,114,26,0.12)', border: '1px solid rgba(232,114,26,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Users size={16} color="var(--orange-500)" />
                </div>
                <div>
                  <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)', marginBottom: 2 }}>{nombre}</div>
                  <div style={{ fontFamily: 'Montserrat', fontSize: '1.1rem', fontWeight: 800, color: 'var(--orange-400)' }}>{data.horas}hs</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tabla de jornadas */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)' }}>
                  {['Fecha', 'Técnico', 'OT', 'Descripción', 'Horas'].map(h => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontFamily: 'Inter', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}><td colSpan={5} style={{ padding: '0.875rem 1rem' }}>
                      <div style={{ height: 12, background: 'var(--navy-700)', borderRadius: 4, animation: 'pulse-sk 1.4s ease infinite' }} />
                    </td></tr>
                  ))
                ) : jornadas.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: 'var(--gray-600)', fontFamily: 'Inter', fontSize: '0.85rem' }}>
                    Sin jornadas en el período seleccionado
                  </td></tr>
                ) : jornadas.map(j => (
                  <tr key={j.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                      {new Date(j.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-300)', whiteSpace: 'nowrap' }}>
                      {j.profiles?.nombre ?? '—'}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>
                      {j.ordenes_trabajo?.tipo}-{String(j.ordenes_trabajo?.numero ?? 0).padStart(4, '0')}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)', maxWidth: 300 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.descripcion ?? '—'}</div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--orange-400)', whiteSpace: 'nowrap' }}>
                      {j.horas}hs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  )
}
