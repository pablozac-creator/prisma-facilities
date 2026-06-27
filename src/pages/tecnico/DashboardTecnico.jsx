import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, Wrench } from 'lucide-react'
import Layout from '../../components/Layout'
import KpiCard from '../../components/ui/KpiCard'
import Badge from '../../components/ui/Badge'
import Card from '../../components/ui/Card'
import PlanoMini from '../../components/PlanoMini'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/tecnico',             label: 'Dashboard',    icon: ClipboardList },
  { path: '/tecnico/mis-ordenes', label: 'Mis Ordenes',  icon: Wrench },
  { path: '/tecnico/jornadas',    label: 'Mis Jornadas', icon: Clock },
]

const EST = {
  pendiente:   { v:'warning', l:'Pendiente' },
  asignada:    { v:'info',    l:'Asignada' },
  en_progreso: { v:'orange',  l:'En Progreso' },
  cerrada:     { v:'success', l:'Cerrada' },
}
const PRIO_COLOR = { urgente:'var(--red)', alta:'var(--yellow)', media:'var(--blue)', baja:'var(--gray-600)' }

export default function DashboardTecnico() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [kpis, setKpis] = useState(null)
  const [misOTs, setMisOTs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (instalacion?.id && profile?.id) fetchData() }, [instalacion?.id, profile?.id])

  async function fetchData() {
    setLoading(true)
    try {
      const { data: ots } = await supabase
        .from('ordenes_trabajo')
        .select('id,tipo,estado,prioridad,titulo,numero,sectores(nombre)')
        .eq('instalacion_id', instalacion.id)
        .eq('asignado_a', profile.id)
        .order('created_at', { ascending: false })
      if (!ots) return
      setKpis({
        asignadas:  ots.filter(o => o.estado === 'asignada').length,
        enProgreso: ots.filter(o => o.estado === 'en_progreso').length,
        cerradas:   ots.filter(o => o.estado === 'cerrada').length,
        urgentes:   ots.filter(o => o.prioridad === 'urgente' && o.estado !== 'cerrada').length,
      })
      setMisOTs(ots.filter(o => o.estado !== 'cerrada').slice(0, 8))
    } finally { setLoading(false) }
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding:'2rem', maxWidth:900, margin:'0 auto' }}>
        <div style={{ marginBottom:'2rem' }}>
          <h1 style={{ fontFamily:'Montserrat', fontSize:'1.3rem', fontWeight:800, color:'#fff', marginBottom:4 }}>
            Hola, {profile?.nombre?.split(' ')[0] ?? 'Tecnico'}
          </h1>
          <p style={{ fontFamily:'Inter', fontSize:'0.8rem', color:'var(--gray-600)' }}>{instalacion?.nombre} · Tus ordenes asignadas</p>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))', gap:'1rem', marginBottom:'1.75rem' }}>
          <KpiCard icon={ClipboardList} label="Asignadas"   value={kpis?.asignadas}  color="var(--orange-500)" loading={loading} />
          <KpiCard icon={Clock}         label="En Progreso" value={kpis?.enProgreso} color="var(--blue)"       loading={loading} />
          <KpiCard icon={CheckCircle}   label="Cerradas"    value={kpis?.cerradas}   color="var(--green)"      loading={loading} />
          <KpiCard icon={ClipboardList} label="Urgentes"    value={kpis?.urgentes}   color="var(--red)"        loading={loading} />
        </div>

        <Card title="Ubicacion de mis OTs en planta" style={{ marginBottom:'1.25rem' }}>
          <div style={{ padding:'0.75rem 1.25rem 1rem' }}>
            <PlanoMini sectores={instalacion?.sectores ?? []} ots={misOTs} detallePath="/tecnico/mis-ordenes" height={240} />
          </div>
        </Card>

        <Card title="Mis Ordenes Activas" action={
          <button onClick={() => navigate('/tecnico/mis-ordenes')} style={{ background:'none', border:'none', color:'var(--orange-500)', fontFamily:'Inter', fontSize:'0.75rem', cursor:'pointer', fontWeight:600 }}>Ver todas</button>
        }>
          <div style={{ padding:'0.5rem 0' }}>
            {loading ? Array.from({length:4}).map((_,i) => (
              <div key={i} style={{ padding:'1rem 1.25rem', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                <div style={{ height:12, background:'var(--navy-700)', borderRadius:4, marginBottom:8, animation:'pulse-sk 1.4s ease infinite' }} />
                <div style={{ height:10, width:'50%', background:'var(--navy-700)', borderRadius:4, animation:'pulse-sk 1.4s ease infinite' }} />
              </div>
            )) : misOTs.length === 0 ? (
              <div style={{ padding:'2.5rem', textAlign:'center', color:'var(--gray-600)', fontFamily:'Inter', fontSize:'0.82rem' }}>No tenes ordenes asignadas</div>
            ) : misOTs.map(ot => {
              const e = EST[ot.estado] ?? EST.asignada
              const pc = PRIO_COLOR[ot.prioridad] ?? 'var(--gray-600)'
              return (
                <div key={ot.id} onClick={() => navigate('/tecnico/mis-ordenes')}
                  style={{ padding:'1rem 1.25rem', borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer', borderLeft:`3px solid ${pc}` }}
                  onMouseEnter={e2 => e2.currentTarget.style.background='rgba(255,255,255,0.02)'}
                  onMouseLeave={e2 => e2.currentTarget.style.background='transparent'}
                >
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontFamily:'Montserrat', fontSize:'0.72rem', fontWeight:700, color:'var(--gray-600)' }}>
                      {ot.tipo}-{String(ot.numero).padStart(4,'0')}
                      {ot.sectores?.nombre && <span style={{ fontWeight:400, marginLeft:8 }}>· {ot.sectores.nombre}</span>}
                    </span>
                    <Badge variant={e.v}>{e.l}</Badge>
                  </div>
                  <div style={{ fontFamily:'Inter', fontSize:'0.82rem', color:'var(--gray-200)' }}>{ot.titulo}</div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </Layout>
  )
}
