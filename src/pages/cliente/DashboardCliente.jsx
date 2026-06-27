import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, AlertTriangle, Plus, CalendarDays, FileCheck } from 'lucide-react'
import Layout from '../../components/Layout'
import KpiCard from '../../components/ui/KpiCard'
import Badge from '../../components/ui/Badge'
import Card from '../../components/ui/Card'
import PlanoMini from '../../components/PlanoMini'
import DonutChart from '../../components/ui/DonutChart'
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
  pendiente:   { v:'warning', l:'Pendiente' },
  asignada:    { v:'info',    l:'Asignada' },
  en_progreso: { v:'orange',  l:'En Progreso' },
  cerrada:     { v:'success', l:'Cerrada' },
  certificada: { v:'success', l:'Certificada' },
  rechazada:   { v:'danger',  l:'Rechazada' },
}

export default function DashboardCliente() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [kpis, setKpis] = useState(null)
  const [recientes, setRecientes] = useState([])
  const [otasPend, setOtasPend] = useState([])
  const [donutEstado, setDonutEstado] = useState([])
  const [loading, setLoading] = useState(true)

  const esResp = ['cliente_responsable','admin'].includes(profile?.rol)
  const menu = esResp ? MENU_RESP : MENU_GER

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
        otasPend:   ots.filter(o => o.tipo === 'OTA' && o.presupuesto_estado === 'pendiente').length,
      })
      setRecientes(ots.slice(0, 6))
      setOtasPend(ots.filter(o => o.tipo === 'OTA' && o.presupuesto_estado === 'pendiente').slice(0, 4))
      setDonutEstado([
        { label: 'Pendiente',   value: ots.filter(o => o.estado === 'pendiente').length,   color: '#F59E0B' },
        { label: 'En Progreso', value: ots.filter(o => o.estado === 'en_progreso').length, color: '#E8721A' },
        { label: 'Cerrada',     value: ots.filter(o => o.estado === 'cerrada').length,     color: '#10B981' },
        { label: 'Certificada', value: ots.filter(o => o.estado === 'certificada').length, color: '#3B82F6' },
      ])
    } finally { setLoading(false) }
  }

  return (
    <Layout menuItems={menu}>
      <div style={{ padding:'2rem', maxWidth:1100, margin:'0 auto' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'2rem' }}>
          <div>
            <h1 style={{ fontFamily:'Montserrat', fontSize:'1.3rem', fontWeight:800, color:'#fff', marginBottom:4 }}>Panel MSU AGRO</h1>
            <p style={{ fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-600)' }}>{instalacion?.nombre} · Servicio Trexon</p>
          </div>
          {esResp && (
            <div style={{ display:'flex', gap:8 }}>
              <button className="prisma-btn-secondary" onClick={() => navigate('/cliente/solicitar-ota')}><Plus size={14} /> OTA</button>
              <button className="prisma-btn-primary" onClick={() => navigate('/cliente/solicitar-ot')}><Plus size={14} /> Solicitar OT</button>
            </div>
          )}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:'1rem', marginBottom:'1.75rem' }}>
          <KpiCard icon={ClipboardList} label="OTs Abiertas"    value={kpis?.abiertas}   color="var(--orange-500)" loading={loading} />
          <KpiCard icon={Clock}         label="En Progreso"     value={kpis?.enProgreso}  color="var(--blue)"       loading={loading} />
          <KpiCard icon={CheckCircle}   label="Completadas"     value={kpis?.cerradas}    color="var(--green)"      loading={loading} />
          <KpiCard icon={AlertTriangle} label="OTAs p/ Aprobar" value={kpis?.otasPend}    color="var(--yellow)"     loading={loading} />
        </div>

        {esResp && otasPend.length > 0 && (
          <Card style={{ marginBottom:'1.25rem' }} title="OTAs con Presupuesto Pendiente" action={
            <button onClick={() => navigate('/cliente/aprobacion-ota')} style={{ background:'none', border:'none', color:'var(--orange-500)', fontFamily:'Inter', fontSize:'0.75rem', cursor:'pointer', fontWeight:600 }}>Ver todas</button>
          }>
            <div style={{ padding:'0.75rem 1.25rem', display:'flex', flexDirection:'column', gap:8 }}>
              {otasPend.map(ota => (
                <div key={ota.id} onClick={() => navigate('/cliente/aprobacion-ota')}
                  style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.75rem 1rem', background:'rgba(245,158,11,0.06)', border:'1px solid rgba(245,158,11,0.15)', borderRadius:'var(--radius-sm)', cursor:'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(245,158,11,0.1)'}
                  onMouseLeave={e => e.currentTarget.style.background='rgba(245,158,11,0.06)'}
                >
                  <div>
                    <span style={{ fontFamily:'Montserrat', fontSize:'0.72rem', fontWeight:700, color:'var(--yellow)' }}>OTA-{String(ota.numero).padStart(4,'0')}</span>
                    <span style={{ fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-400)', marginLeft:12 }}>{ota.titulo}</span>
                  </div>
                  <Badge variant="warning">Requiere aprobacion</Badge>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Gráfico donut estado OTs */}
        <Card title="Distribución de Órdenes por Estado" style={{ marginBottom:'1.25rem' }}>
          <div style={{ display:'flex', justifyContent:'center', padding:'1rem 0.75rem 1.25rem' }}>
            <DonutChart data={donutEstado} size={160} thickness={28}
              centerLabel={donutEstado.reduce((s,d)=>s+d.value,0).toString()}
              centerSub="órdenes" />
          </div>
        </Card>

        {/* Plano interactivo */}
        <Card title="Plano de Planta — Estado en tiempo real" style={{ marginBottom:'1.25rem' }}>
          <div style={{ padding:'0.75rem 1.25rem 1rem' }}>
            <PlanoMini sectores={instalacion?.sectores ?? []} ots={recientes} height={260} />
          </div>
        </Card>

        <Card title="Seguimiento de Ordenes" action={
          <button onClick={() => navigate('/cliente/seguimiento')} style={{ background:'none', border:'none', color:'var(--orange-500)', fontFamily:'Inter', fontSize:'0.75rem', cursor:'pointer', fontWeight:600 }}>Ver todas</button>
        }>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead><tr style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                {['#','Tipo','Titulo','Sector','Estado'].map(h => (
                  <th key={h} style={{ padding:'0.6rem 1rem', textAlign:'left', fontFamily:'Inter', fontSize:'0.68rem', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--gray-600)', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? Array.from({length:4}).map((_,i) => (
                  <tr key={i}><td colSpan={5} style={{ padding:'0.75rem 1rem' }}>
                    <div style={{ height:12, background:'var(--navy-700)', borderRadius:4, animation:'pulse-sk 1.4s ease infinite' }} />
                  </td></tr>
                )) : recientes.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding:'2rem', textAlign:'center', color:'var(--gray-600)', fontFamily:'Inter', fontSize:'0.82rem' }}>
                    Sin ordenes aun.{esResp && <span style={{ color:'var(--orange-500)', cursor:'pointer', marginLeft:6 }} onClick={() => navigate('/cliente/solicitar-ot')}>Solicitar primera OT</span>}
                  </td></tr>
                ) : recientes.map(ot => {
                  const e = EST[ot.estado] ?? EST.pendiente
                  return (
                    <tr key={ot.id}
                      style={{ borderBottom:'1px solid rgba(255,255,255,0.03)' }}
                      onMouseEnter={e2 => e2.currentTarget.style.background='rgba(255,255,255,0.02)'}
                      onMouseLeave={e2 => e2.currentTarget.style.background='transparent'}
                    >
                      <td style={{ padding:'0.7rem 1rem', fontFamily:'Montserrat', fontSize:'0.72rem', fontWeight:700, color:'var(--gray-600)', whiteSpace:'nowrap' }}>{ot.tipo}-{String(ot.numero).padStart(4,'0')}</td>
                      <td style={{ padding:'0.7rem 1rem' }}><Badge variant={ot.tipo==='OTA'?'orange':'info'}>{ot.tipo}</Badge></td>
                      <td style={{ padding:'0.7rem 1rem', fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-200)', maxWidth:240 }}>
                        <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ot.titulo}</div>
                      </td>
                      <td style={{ padding:'0.7rem 1rem', fontFamily:'Inter', fontSize:'0.75rem', color:'var(--gray-600)', whiteSpace:'nowrap' }}>{ot.sectores?.nombre ?? '-'}</td>
                      <td style={{ padding:'0.7rem 1rem' }}><Badge variant={e.v}>{e.l}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Layout>
  )
}
