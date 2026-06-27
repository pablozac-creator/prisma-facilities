import { useEffect, useState } from 'react'
import { ClipboardList, Clock, CheckCircle, FileText, Map, Plus, Award, Send , LayoutDashboard, CalendarDays, BarChart2 } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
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

const EST_CERT = {
  borrador:   { v: 'neutral',  l: 'Borrador' },
  presentada: { v: 'info',     l: 'Presentada' },
  aprobada:   { v: 'success',  l: 'Aprobada' },
}

const labelStyle = { fontFamily: 'Inter', fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-500)', display: 'block', marginBottom: 5 }
const inputStyle = { width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.55rem 0.75rem', outline: 'none' }

export default function Certificaciones() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const [certs, setCerts] = useState([])
  const [otsCerradas, setOtsCerradas] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  // Form
  const [periodo, setPeriodo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [monto, setMonto] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingId, setSavingId] = useState(null)

  useEffect(() => { if (instalacion?.id) { fetchCerts(); fetchOtsCerradas() } }, [instalacion?.id])

  async function fetchCerts() {
    setLoading(true)
    const { data } = await supabase
      .from('certificaciones')
      .select('*')
      .eq('instalacion_id', instalacion.id)
      .order('created_at', { ascending: false })
    setCerts(data ?? [])
    setLoading(false)
  }

  async function fetchOtsCerradas() {
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id, tipo, numero, titulo, fecha_cierre')
      .eq('instalacion_id', instalacion.id)
      .eq('estado', 'cerrada')
      .order('fecha_cierre', { ascending: false })
    setOtsCerradas(data ?? [])
  }

  async function handleCrear(e) {
    e.preventDefault()
    if (!periodo.trim()) return
    setSaving(true)
    const { error } = await supabase.from('certificaciones').insert({
      instalacion_id: instalacion.id,
      periodo: periodo.trim(),
      descripcion: descripcion.trim() || null,
      monto_total: parseFloat(monto) || null,
      estado: 'borrador',
      generado_por: profile.id,
    })
    setSaving(false)
    if (!error) {
      setPeriodo(''); setDescripcion(''); setMonto('')
      setShowForm(false)
      await fetchCerts()
    }
  }

  async function handlePresentar(id) {
    setSavingId(id)
    await supabase.from('certificaciones').update({
      estado: 'presentada',
      fecha_presentacion: new Date().toISOString(),
    }).eq('id', id)
    await fetchCerts()
    setSavingId(null)
  }

  async function handleCertificarOts() {
    if (otsCerradas.length === 0) return
    await supabase.from('ordenes_trabajo')
      .update({ estado: 'certificada', certificado_por: profile.id, fecha_certificacion: new Date().toISOString() })
      .in('id', otsCerradas.map(o => o.id))
    await fetchOtsCerradas()
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 1000, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>Certificaciones</h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>{instalacion?.nombre}</p>
          </div>
          <button className="prisma-btn-primary" onClick={() => setShowForm(v => !v)}>
            <Plus size={14} /> Nueva Certificacion
          </button>
        </div>

        {/* OTs cerradas pendientes de certificar */}
        {otsCerradas.length > 0 && (
          <div style={{ background: 'rgba(232,114,26,0.06)', border: '1px solid rgba(232,114,26,0.2)', borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--orange-400)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={15} /> OTs cerradas pendientes de certificar ({otsCerradas.length})
              </h3>
              <button onClick={handleCertificarOts} className="prisma-btn-primary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.875rem' }}>
                Certificar todas
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {otsCerradas.slice(0, 5).map(ot => (
                <div key={ot.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)' }}>
                    {ot.tipo}-{String(ot.numero).padStart(4, '0')}
                  </span>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-400)', flex: 1 }}>{ot.titulo}</span>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-700)' }}>
                    {ot.fecha_cierre ? new Date(ot.fecha_cierre).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form nueva certificacion */}
        {showForm && (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)', marginBottom: '1rem' }}>Nueva Certificacion</h3>
            <form onSubmit={handleCrear} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
              <div>
                <label style={labelStyle}>Período <span style={{ color: 'var(--red)' }}>*</span></label>
                <input value={periodo} onChange={e => setPeriodo(e.target.value)} placeholder="Ej: Junio 2026" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Monto total (ARS)</label>
                <input type="number" min="0" step="0.01" value={monto} onChange={e => setMonto(e.target.value)} placeholder="0.00" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Descripcion / detalle</label>
                <textarea value={descripcion} onChange={e => setDescripcion(e.target.value)} placeholder="OTs incluidas, resumen de trabajos realizados..." style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowForm(false)}
                  style={{ padding: '0.55rem 1.25rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-500)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" className="prisma-btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Crear Certificacion'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lista de certificaciones */}
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 80, background: 'var(--navy-800)', borderRadius: 10, marginBottom: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : certs.length === 0 ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '3rem', textAlign: 'center' }}>
            <CheckCircle size={36} color="var(--gray-700)" style={{ marginBottom: 10 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>Sin certificaciones generadas aún</p>
          </div>
        ) : certs.map(c => {
          const eb = EST_CERT[c.estado] ?? EST_CERT.borrador
          return (
            <div key={c.id} style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem 1.5rem', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 5 }}>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>{c.periodo}</span>
                    <Badge variant={eb.v}>{eb.l}</Badge>
                  </div>
                  {c.descripcion && <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-500)', marginBottom: 4 }}>{c.descripcion}</p>}
                  <div style={{ display: 'flex', gap: 12 }}>
                    {c.monto_total && (
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--orange-400)' }}>
                        $ {Number(c.monto_total).toLocaleString('es-AR')}
                      </span>
                    )}
                    <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-700)' }}>
                      Creada {new Date(c.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                    </span>
                  </div>
                </div>
                {c.estado === 'borrador' && (
                  <button
                    onClick={() => handlePresentar(c.id)}
                    disabled={savingId === c.id}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.5rem 1rem', borderRadius: 8, border: '1px solid rgba(59,130,246,0.3)', background: 'rgba(59,130,246,0.08)', color: '#60A5FA', fontFamily: 'Inter', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' }}
                  >
                    <Send size={13} /> {savingId === c.id ? 'Enviando...' : 'Presentar al cliente'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
