import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, AlertTriangle, FileText, Plus, Map, CalendarDays, BarChart2 } from 'lucide-react'
import Layout from '../../components/Layout'
import KpiCard from '../../components/ui/KpiCard'
import Badge from '../../components/ui/Badge'
import Card from '../../components/ui/Card'
import PlanoMini from '../../components/PlanoMini'
import DonutChart from '../../components/ui/DonutChart'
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
  baja: { v:'neutral',l:'Baja' }, media:{v:'info',l:'Media'},
  alta:{v:'warning',l:'Alta'}, urgente:{v:'danger',l:'Urgente'}
}

export default function DashboardJefe() {
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()
  const [kpis, setKpis] = useState(null)
  const [recientes, setRecientes] = useState([])
  const [otasPend, setOtasPend] = useState([])
  const [donutEstado, setDonutEstado] = useState([])
  const [donutPrioridad, setDonutPrioridad] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (instalacion?.id) fetchData() }, [instalacion?.id])

  async function fetchData() {
    setLoading(true)
    try {
      const { data: ots } = await supabase
        .from('ordenes_trabajo')
        .select('id,tipo,estado,prioridad,titulo,numero,presupuesto_estado,sectores(nombre),created_at')
        .eq('instalacion_id', instalacion.id)
        .order('created_at', { ascending: false })
      if (!ots) return
      setKpis({
        abiertas:   ots.filter(o => ['pendiente','asignada','en_progreso'].includes(o.estado)).length,
        enProgreso: ots.filter(o => o.estado === 'en_progreso').length,
        cerradas:   ots.filter(o => o.estado === 'cerrada').length,
        urgentes:   ots.filter(o => o.prioridad === 'urgente' && o.estado !== 'cerrada').length,
      })
      setRecientes(ots.slice(0, 8))
      setOtasPend(ots.filter(o => o.tipo === 'OTA' && o.presupuesto_estado === 'pendiente').slice(0, 5))
      setDonutEstado([
        { label: 'Pendiente',   value: ots.filter(o => o.estado === 'pendiente').length,   color: '#F59E0B' },
        { label: 'Asignada',    value: ots.filter(o => o.estado === 'asignada').length,    color: '#3B82F6' },
        { label: 'En Progreso', value: ots.filter(o => o.estado === 'en_progreso').length, color: '#E8721A' },
        { label: 'Cerrada',     value: ots.filter(o => o.estado === 'cerrada').length,     color: '#10B981' },
      ])
      setDonutPrioridad([
        { label: 'Urgente', value: ots.filter(o => o.prioridad === 'urgente').length, color: '#EF4444' },
        { label: 'Alta',    value: ots.filter(o => o.prioridad === 'alta').length,    color: '#F59E0B' },
        { label: 'Media',   value: ots.filter(o => o.prioridad === 'media').length,   color: '#3B82F6' },
        { label: 'Baja',    value: ots.filter(o => o.prioridad === 'baja').length,    color: '#546670' },
      ])
    } finally { setLoading(false) }
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'2rem' }}>
          <div>
            <h1 style={{ fontFamily:'Montserrat', fontSize:'1.3rem', fontWeight:800, color:'#fff', marginBottom:4 }}>Panel Jefe Tecnico</h1>
            <p style={{ fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-600)' }}>{instalacion?.nombre} · {instalacion?.cliente}</p>
          </div>
          <button className="prisma-btn-primary" onClick={() => navigate('/jefe/ordenes/nueva')}><Plus size={15} /> Nueva OT</button>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:'1rem', marginBottom:'1.75rem' }}>
          <KpiCard icon={ClipboardList} label="OTs Abiertas"  value={kpis?.abiertas}   color="var(--orange-500)" loading={loading} />
          <KpiCard icon={Clock}         label="En Progreso"   value={kpis?.enProgreso}  color="var(--blue)"       loading={loading} />
          <KpiCard icon={CheckCircle}   label="Cerradas"      value={kpis?.cerradas}    color="var(--green)"      loading={loading} />
          <KpiCard icon={AlertTriangle} label="Urgentes"      value={kpis?.urgentes}    color="var(--red)"        loading={loading} />
        </div>

        {/* Gráficos donut */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
          <Card title="OTs por Estado">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem 0.75rem 1.25rem' }}>
              <DonutChart data={donutEstado} size={160} thickness={28}
                centerLabel={donutEstado.reduce((s,d)=>s+d.value,0).toString()}
                centerSub="órdenes" />
            </div>
          </Card>
          <Card title="OTs por Prioridad">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem 0.75rem 1.25rem' }}>
              <DonutChart data={donutPrioridad} size={160} thickness={28}
                centerLabel={donutPrioridad.reduce((s,d)=>s+d.value,0).toString()}
                centerSub="órdenes" />
            </div>
          </Card>
        </div>

        {/* Plano interactivo */}
        <Card title="Plano de Planta — OTs Activas" action={
          <button onClick={() => navigate('/jefe/plano')} style={{ background:'none', border:'none', color:'var(--orange-500)', fontFamily:'Inter', fontSize:'0.75rem', cursor:'pointer', fontWeight:600 }}>Ver completo →</button>
        } style={{ marginBottom:'1.25rem' }}>
          <div style={{ padding:'0.75rem 1.25rem 1rem' }}>
            <PlanoMini sectores={instalacion?.sectores ?? []} ots={recientes} detallePath="/jefe/ordenes" height={280} />
          </div>
        </Card>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 340px', gap:'1.25rem' }}>
          <Card title="Ordenes Recientes" action={
            <button onClick={() => navigate('/jefe/ordenes')} style={{ background:'none', border:'none', color:'var(--orange-500)', fontFamily:'Inter', fontSize:'0.75rem', cursor:'pointer', fontWeight:600 }}>Ver todas</button>
          }>
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead><tr style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                  {['#','Tipo','Titulo','Sector','Prioridad','Estado'].map(h => (
                    <th key={h} style={{ padding:'0.6rem 1rem', textAlign:'left', fontFamily:'Inter', fontSize:'0.68rem', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--gray-600)', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {loading ? Array.from({length:5}).map((_,i) => (
                    <tr key={i}><td colSpan={6} style={{ padding:'0.75rem 1rem' }}>
                      <div style={{ height:12, background:'var(--navy-700)', borderRadius:4, animation:'pulse-sk 1.4s ease infinite' }} />
                    </td></tr>
                  )) : recientes.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding:'2rem', textAlign:'center', color:'var(--gray-600)', fontFamily:'Inter', fontSize:'0.82rem' }}>Sin ordenes</td></tr>
                  ) : recientes.map(ot => {
                    const e = EST[ot.estado] ?? EST.pendiente
                    const p = PRI[ot.prioridad] ?? PRI.media
                    return (
                      <tr key={ot.id} onClick={() => navigate(`/jefe/ordenes/${ot.id}`)}
                        style={{ borderBottom:'1px solid rgba(255,255,255,0.03)', cursor:'pointer' }}
                        onMouseEnter={e2 => e2.currentTarget.style.background='rgba(255,255,255,0.02)'}
                        onMouseLeave={e2 => e2.currentTarget.style.background='transparent'}
                      >
                        <td style={{ padding:'0.7rem 1rem', fontFamily:'Montserrat', fontSize:'0.72rem', fontWeight:700, color:'var(--gray-600)', whiteSpace:'nowrap' }}>{ot.tipo}-{String(ot.numero).padStart(4,'0')}</td>
                        <td style={{ padding:'0.7rem 1rem' }}><Badge variant={ot.tipo==='OTA'?'orange':'info'}>{ot.tipo}</Badge></td>
                        <td style={{ padding:'0.7rem 1rem', fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-200)', maxWidth:220 }}>
                          <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ot.titulo}</div>
                        </td>
                        <td style={{ padding:'0.7rem 1rem', fontFamily:'Inter', fontSize:'0.75rem', color:'var(--gray-600)', whiteSpace:'nowrap' }}>{ot.sectores?.nombre ?? '-'}</td>
                        <td style={{ padding:'0.7rem 1rem' }}><Badge variant={p.v}>{p.l}</Badge></td>
                        <td style={{ padding:'0.7rem 1rem' }}><Badge variant={e.v}>{e.l}</Badge></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="OTAs Pendientes de Presupuesto">
            <div style={{ padding:'0.5rem 0' }}>
              {loading ? Array.from({length:3}).map((_,i) => (
                <div key={i} style={{ padding:'0.875rem 1.25rem', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                  <div style={{ height:10, background:'var(--navy-700)', borderRadius:4, marginBottom:8, animation:'pulse-sk 1.4s ease infinite' }} />
                  <div style={{ height:10, width:'60%', background:'var(--navy-700)', borderRadius:4, animation:'pulse-sk 1.4s ease infinite' }} />
                </div>
              )) : otasPend.length === 0 ? (
                <div style={{ padding:'2rem', textAlign:'center', color:'var(--gray-600)', fontFamily:'Inter', fontSize:'0.8rem' }}>Sin OTAs pendientes</div>
              ) : otasPend.map(ota => (
                <div key={ota.id} onClick={() => navigate(`/jefe/ordenes/${ota.id}`)}
                  style={{ padding:'0.875rem 1.25rem', borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.02)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}
                >
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 }}>
                    <span style={{ fontFamily:'Montserrat', fontSize:'0.72rem', fontWeight:700, color:'var(--orange-500)' }}>OTA-{String(ota.numero).padStart(4,'0')}</span>
                    <Badge variant="warning">Presup. pendiente</Badge>
                  </div>
                  <div style={{ fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-400)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ota.titulo}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  )
}
