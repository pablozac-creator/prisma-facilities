import { useEffect, useState } from 'react'
import { ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, Award, ThumbsUp } from 'lucide-react'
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
const MENU_GER = [
  { path: '/cliente',               label: 'Dashboard',        icon: ClipboardList },
  { path: '/cliente/seguimiento',   label: 'Seguimiento OTs',  icon: FileCheck },
  { path: '/cliente/solicitar-ota', label: 'Solicitar OTA',    icon: Plus },
  { path: '/cliente/certificaciones',label: 'Certificaciones', icon: FileCheck },
]

const EST_CERT = {
  borrador:   { v: 'neutral', l: 'Borrador' },
  presentada: { v: 'info',    l: 'Presentada por Trexon' },
  aprobada:   { v: 'success', l: 'Aprobada' },
}

export default function CertificacionesCliente() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [approvingId, setApprovingId] = useState(null)

  const esResp = ['cliente_responsable', 'admin'].includes(profile?.rol)
  const menu = esResp ? MENU_RESP : MENU_GER

  useEffect(() => { if (instalacion?.id) fetchCerts() }, [instalacion?.id])

  async function fetchCerts() {
    setLoading(true)
    const { data } = await supabase
      .from('certificaciones')
      .select('*')
      .eq('instalacion_id', instalacion.id)
      .neq('estado', 'borrador')
      .order('created_at', { ascending: false })
    setCerts(data ?? [])
    setLoading(false)
  }

  async function handleAprobar(id) {
    if (!esResp) return
    setApprovingId(id)
    await supabase.from('certificaciones').update({
      estado: 'aprobada',
      aprobado_por: profile.id,
      fecha_aprobacion: new Date().toISOString(),
    }).eq('id', id)
    await fetchCerts()
    setApprovingId(null)
  }

  const pendientes = certs.filter(c => c.estado === 'presentada')
  const aprobadas  = certs.filter(c => c.estado === 'aprobada')

  return (
    <Layout menuItems={menu}>
      <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Certificaciones
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '2rem' }}>
          {instalacion?.nombre} · Certificaciones de servicio Trexon
        </p>

        {/* Pendientes de aprobación */}
        {pendientes.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--orange-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={15} /> Pendientes de aprobacion ({pendientes.length})
            </h2>
            {pendientes.map(c => (
              <div key={c.id} style={{
                background: 'var(--navy-800)',
                border: '1px solid rgba(59,130,246,0.25)',
                borderRadius: 12, padding: '1.5rem', marginBottom: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <h3 style={{ fontFamily: 'Montserrat', fontSize: '1rem', fontWeight: 800, color: '#fff' }}>{c.periodo}</h3>
                      <Badge variant="info">Pendiente aprobacion</Badge>
                    </div>
                    {c.descripcion && (
                      <p style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-400)', marginBottom: 10, lineHeight: 1.6 }}>{c.descripcion}</p>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      {c.monto_total && (
                        <div>
                          <span style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Monto</span>
                          <span style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 800, color: 'var(--orange-400)' }}>
                            $ {Number(c.monto_total).toLocaleString('es-AR')}
                          </span>
                        </div>
                      )}
                      {c.fecha_presentacion && (
                        <div>
                          <span style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Presentada</span>
                          <span style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-400)' }}>
                            {new Date(c.fecha_presentacion).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  {esResp && (
                    <button
                      onClick={() => handleAprobar(c.id)}
                      disabled={approvingId === c.id}
                      className="prisma-btn-primary"
                      style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                    >
                      <ThumbsUp size={14} /> {approvingId === c.id ? 'Aprobando...' : 'Aprobar Certificacion'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Historial aprobadas */}
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} style={{ height: 80, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : (
          <>
            {aprobadas.length > 0 && (
              <h2 style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
                Historial
              </h2>
            )}
            {aprobadas.map(c => (
              <div key={c.id} style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: '1rem 1.25rem', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.9rem', fontWeight: 700, color: 'var(--gray-300)' }}>{c.periodo}</span>
                      <Badge variant="success">Aprobada</Badge>
                    </div>
                    {c.fecha_aprobacion && (
                      <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-700)' }}>
                        Aprobada el {new Date(c.fecha_aprobacion).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                    )}
                  </div>
                  {c.monto_total && (
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.95rem', fontWeight: 700, color: 'var(--green)' }}>
                      $ {Number(c.monto_total).toLocaleString('es-AR')}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {certs.length === 0 && !loading && (
              <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '3rem', textAlign: 'center' }}>
                <CheckCircle size={36} color="var(--gray-700)" style={{ marginBottom: 10 }} />
                <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                  Trexon aún no ha generado certificaciones para esta instalación
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  )
}
