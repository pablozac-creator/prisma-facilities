import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Users, ClipboardList, CheckCircle, AlertTriangle, Clock, Settings, UserCog } from 'lucide-react'
import Layout from '../../components/Layout'
import KpiCard from '../../components/ui/KpiCard'
import Badge from '../../components/ui/Badge'
import Card from '../../components/ui/Card'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/admin',              label: 'Dashboard',      icon: Building2 },
  { path: '/admin/instalaciones',label: 'Instalaciones',  icon: Building2 },
  { path: '/admin/usuarios',     label: 'Usuarios',       icon: UserCog },
]

const ROL_BADGE = {
  admin:               { v: 'danger',  l: 'Admin' },
  jefe_tecnico:        { v: 'orange',  l: 'Jefe Tecnico' },
  tecnico:             { v: 'info',    l: 'Tecnico' },
  cliente_responsable: { v: 'success', l: 'Resp. MSU' },
  cliente_gerente:     { v: 'neutral', l: 'Gerente MSU' },
}

const EST_BADGE = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Progreso' },
  cerrada:     { v: 'success', l: 'Cerrada' },
  certificada: { v: 'success', l: 'Certificada' },
}

export default function DashboardAdmin() {
  const navigate = useNavigate()
  const [kpis, setKpis] = useState(null)
  const [usuarios, setUsuarios] = useState([])
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [{ data: perfiles }, { data: instalaciones }, { data: ordenes }] = await Promise.all([
        supabase.from('profiles').select('id, nombre, rol, instalacion_id, instalaciones(nombre)'),
        supabase.from('instalaciones').select('id, nombre, cliente, estado'),
        supabase.from('ordenes_trabajo').select('id, tipo, estado, prioridad, titulo, numero, instalacion_id, instalaciones(nombre)').order('created_at', { ascending: false }).limit(10),
      ])

      setKpis({
        instalaciones: instalaciones?.length ?? 0,
        usuarios:      perfiles?.length ?? 0,
        otsAbiertas:   ordenes?.filter(o => ['pendiente','asignada','en_progreso'].includes(o.estado)).length ?? 0,
        otsCerradas:   ordenes?.filter(o => o.estado === 'cerrada').length ?? 0,
      })
      setUsuarios(perfiles ?? [])
      setOts(ordenes ?? [])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
            Panel Administrador
          </h1>
          <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
            PRISMA Facilities — Trexon SRL
          </p>
        </div>

        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          <KpiCard icon={Building2}    label="Instalaciones"  value={kpis?.instalaciones} color="var(--orange-500)" loading={loading} />
          <KpiCard icon={Users}        label="Usuarios"       value={kpis?.usuarios}      color="var(--blue)"       loading={loading} />
          <KpiCard icon={ClipboardList}label="OTs Abiertas"   value={kpis?.otsAbiertas}   color="var(--yellow)"     loading={loading} />
          <KpiCard icon={CheckCircle}  label="OTs Cerradas"   value={kpis?.otsCerradas}   color="var(--green)"      loading={loading} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>

          {/* Usuarios */}
          <Card title="Usuarios del sistema" action={
            <button onClick={() => navigate('/admin/usuarios')} style={{ background: 'none', border: 'none', color: 'var(--orange-500)', fontFamily: 'Inter', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}>
              Gestionar →
            </button>
          }>
            <div style={{ padding: '0.5rem 0' }}>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ height: 11, background: 'var(--navy-700)', borderRadius: 4, marginBottom: 7, animation: 'pulse-sk 1.4s ease infinite' }} />
                    <div style={{ height: 9, width: '40%', background: 'var(--navy-700)', borderRadius: 4, animation: 'pulse-sk 1.4s ease infinite' }} />
                  </div>
                ))
              ) : usuarios.map(u => {
                const rb = ROL_BADGE[u.rol] ?? ROL_BADGE.tecnico
                return (
                  <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.82rem', fontWeight: 500, color: 'var(--gray-200)', marginBottom: 2 }}>{u.nombre}</div>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)' }}>{u.instalaciones?.nombre ?? 'Sin instalacion'}</div>
                    </div>
                    <Badge variant={rb.v}>{rb.l}</Badge>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* OTs recientes */}
          <Card title="Ordenes recientes (todas las instalaciones)">
            <div style={{ padding: '0.5rem 0' }}>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ height: 11, background: 'var(--navy-700)', borderRadius: 4, marginBottom: 7, animation: 'pulse-sk 1.4s ease infinite' }} />
                    <div style={{ height: 9, width: '50%', background: 'var(--navy-700)', borderRadius: 4, animation: 'pulse-sk 1.4s ease infinite' }} />
                  </div>
                ))
              ) : ots.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-600)', fontFamily: 'Inter', fontSize: '0.82rem' }}>
                  Sin ordenes aun
                </div>
              ) : ots.map(ot => {
                const e = EST_BADGE[ot.estado] ?? EST_BADGE.pendiente
                return (
                  <div key={ot.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div>
                      <div style={{ fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: 2 }}>
                        {ot.tipo}-{String(ot.numero).padStart(4, '0')} · {ot.instalaciones?.nombre}
                      </div>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
                        {ot.titulo}
                      </div>
                    </div>
                    <Badge variant={e.v}>{e.l}</Badge>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  )
}
