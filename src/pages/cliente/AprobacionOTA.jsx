import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, ThumbsUp, ThumbsDown } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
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

const PRES_BADGE = {
  pendiente: { v: 'warning', l: 'Pendiente aprobacion' },
  aprobado:  { v: 'success', l: 'Aprobado' },
  rechazado: { v: 'danger',  l: 'Rechazado' },
}

const PRI = {
  baja:    { v: 'neutral', l: 'Baja' },
  media:   { v: 'info',    l: 'Media' },
  alta:    { v: 'warning', l: 'Alta' },
  urgente: { v: 'danger',  l: 'Urgente' },
}

export default function AprobacionOTA() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [otas, setOtas] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null)

  useEffect(() => { if (instalacion?.id) fetchOtas() }, [instalacion?.id])

  async function fetchOtas() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id,tipo,numero,titulo,descripcion,prioridad,presupuesto_estado,presupuesto_monto,presupuesto_descripcion,created_at,sectores(nombre)')
      .eq('instalacion_id', instalacion.id)
      .eq('tipo', 'OTA')
      .order('created_at', { ascending: false })
    setOtas(data ?? [])
    setLoading(false)
  }

  async function handleDecision(id, decision) {
    setSaving(id)
    await supabase.from('ordenes_trabajo').update({
      presupuesto_estado: decision,
      aprobado_por: profile.id,
      ...(decision === 'aprobado' ? { estado: 'asignada' } : { estado: 'rechazada' }),
    }).eq('id', id)
    await fetchOtas()
    setSaving(null)
  }

  const pendientes = otas.filter(o => o.presupuesto_estado === 'pendiente')
  const resueltas  = otas.filter(o => o.presupuesto_estado !== 'pendiente')

  return (
    <Layout menuItems={MENU_RESP}>
      <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Aprobacion de OTAs
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '2rem' }}>
          {instalacion?.nombre} · Ordenes de Trabajo Adicionales pendientes de presupuesto
        </p>

        {/* Pendientes */}
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} style={{ height: 140, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 12, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : pendientes.length === 0 && !loading ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '3rem', textAlign: 'center' }}>
            <CheckCircle size={40} color="var(--green)" style={{ marginBottom: 16 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.9rem', color: 'var(--gray-400)' }}>No hay OTAs pendientes de aprobacion</p>
          </div>
        ) : pendientes.map(ota => {
          const p = PRI[ota.prioridad] ?? PRI.media
          const isSaving = saving === ota.id
          return (
            <div key={ota.id} style={{
              background: 'var(--navy-800)',
              border: '1px solid rgba(245,158,11,0.25)',
              borderRadius: 12, padding: '1.5rem', marginBottom: '1rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--orange-500)' }}>
                      OTA-{String(ota.numero).padStart(4, '0')}
                    </span>
                    <Badge variant={p.v}>{p.l}</Badge>
                    <Badge variant="warning">Presupuesto pendiente</Badge>
                  </div>
                  <h3 style={{ fontFamily: 'Inter', fontSize: '0.95rem', fontWeight: 600, color: '#fff', marginBottom: 4 }}>{ota.titulo}</h3>
                  <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-500)' }}>
                    {ota.sectores?.nombre ?? 'Sin sector'} · Solicitada el {new Date(ota.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </p>
                </div>
              </div>

              {ota.descripcion && (
                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '0.875rem', marginBottom: '1rem' }}>
                  <p style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-400)', margin: 0, lineHeight: 1.6 }}>{ota.descripcion}</p>
                </div>
              )}

              {ota.presupuesto_monto || ota.presupuesto_descripcion ? (
                <div style={{ background: 'rgba(232,114,26,0.06)', border: '1px solid rgba(232,114,26,0.15)', borderRadius: 8, padding: '0.875rem', marginBottom: '1rem' }}>
                  <div style={{ fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, color: 'var(--orange-400)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6 }}>
                    Presupuesto Trexon
                  </div>
                  {ota.presupuesto_monto && (
                    <div style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
                      $ {Number(ota.presupuesto_monto).toLocaleString('es-AR')}
                    </div>
                  )}
                  {ota.presupuesto_descripcion && (
                    <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-400)', margin: 0, lineHeight: 1.5 }}>{ota.presupuesto_descripcion}</p>
                  )}
                </div>
              ) : (
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem' }}>
                  <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', margin: 0, fontStyle: 'italic' }}>
                    El equipo Trexon aun no cargó el presupuesto para esta OTA.
                  </p>
                </div>
              )}

              {ota.presupuesto_monto && (
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => handleDecision(ota.id, 'rechazado')}
                    disabled={isSaving}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '0.55rem 1.25rem', borderRadius: 8,
                      border: '1px solid rgba(239,68,68,0.3)',
                      background: 'rgba(239,68,68,0.08)',
                      color: 'var(--red)', fontFamily: 'Inter', fontSize: '0.82rem',
                      cursor: 'pointer', fontWeight: 600,
                    }}
                  >
                    <ThumbsDown size={14} /> Rechazar
                  </button>
                  <button
                    onClick={() => handleDecision(ota.id, 'aprobado')}
                    disabled={isSaving}
                    className="prisma-btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <ThumbsUp size={14} /> {isSaving ? 'Procesando...' : 'Aprobar Presupuesto'}
                  </button>
                </div>
              )}
            </div>
          )
        })}

        {/* Historial */}
        {resueltas.length > 0 && (
          <>
            <h2 style={{ fontFamily: 'Montserrat', fontSize: '0.9rem', fontWeight: 700, color: 'var(--gray-600)', marginTop: '2rem', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Historial
            </h2>
            {resueltas.map(ota => {
              const pb = PRES_BADGE[ota.presupuesto_estado] ?? PRES_BADGE.pendiente
              return (
                <div key={ota.id} style={{
                  background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: 10, padding: '1rem 1.25rem', marginBottom: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  opacity: 0.7,
                }}>
                  <div>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                      OTA-{String(ota.numero).padStart(4, '0')}
                    </span>
                    <span style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-400)', marginLeft: 12 }}>{ota.titulo}</span>
                  </div>
                  <Badge variant={pb.v}>{pb.l}</Badge>
                </div>
              )
            })}
          </>
        )}
      </div>
    </Layout>
  )
}
