import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ClipboardList, Clock, ArrowLeft, CheckCircle, Camera, Plus } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import EvidenciasOT from '../../components/EvidenciasOT'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/tecnico',             label: 'Dashboard',    icon: ClipboardList },
  { path: '/tecnico/mis-ordenes', label: 'Mis Ordenes',  icon: ClipboardList },
  { path: '/tecnico/jornadas',    label: 'Mis Jornadas', icon: Clock },
]

const PRI = {
  baja:    { v: 'neutral', l: 'Baja',    border: '#6B7280' },
  media:   { v: 'info',    l: 'Media',   border: '#3B82F6' },
  alta:    { v: 'warning', l: 'Alta',    border: '#F59E0B' },
  urgente: { v: 'danger',  l: 'Urgente', border: '#EF4444' },
}

const labelStyle = { fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-400)', display: 'block', marginBottom: 6 }
const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)',
  color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.85rem',
  borderRadius: 8, padding: '0.6rem 0.875rem', outline: 'none',
}

export default function CerrarOT() {
  const { id } = useParams()
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [ot, setOt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [jornadas, setJornadas] = useState([])
  const [cerrado, setCerrado] = useState(false)

  // Form jornada cierre
  const [jorFecha, setJorFecha] = useState(new Date().toISOString().split('T')[0])
  const [jorHoras, setJorHoras] = useState('')
  const [jorDesc, setJorDesc] = useState('')
  const [savingJor, setSavingJor] = useState(false)

  // Form cierre
  const [notasCierre, setNotasCierre] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (id) { fetchOt(); fetchJornadas() } }, [id])

  async function fetchOt() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('*,sectores(nombre,color)')
      .eq('id', id)
      .single()
    setOt(data)
    setLoading(false)
  }

  async function fetchJornadas() {
    const { data } = await supabase
      .from('jornadas')
      .select('id,fecha,horas,descripcion')
      .eq('ot_id', id)
      .eq('tecnico_id', profile?.id)
      .order('fecha', { ascending: false })
    setJornadas(data ?? [])
  }

  async function handleAgregarJornada(e) {
    e.preventDefault()
    if (!jorHoras) return
    setSavingJor(true)
    await supabase.from('jornadas').insert({
      ot_id: id,
      tecnico_id: profile.id,
      instalacion_id: instalacion.id,
      fecha: jorFecha,
      horas: parseFloat(jorHoras),
      descripcion: jorDesc || null,
    })
    setJorHoras('')
    setJorDesc('')
    await fetchJornadas()
    setSavingJor(false)
  }

  async function handleCerrar(e) {
    e.preventDefault()
    setSaving(true)

    // Si queda horas sin registrar, agregar jornada de cierre primero
    if (jorHoras) {
      await supabase.from('jornadas').insert({
        ot_id: id,
        tecnico_id: profile.id,
        instalacion_id: instalacion.id,
        fecha: jorFecha,
        horas: parseFloat(jorHoras),
        descripcion: jorDesc || 'Jornada de cierre',
      })
    }

    await supabase.from('ordenes_trabajo').update({
      estado: 'cerrada',
      fecha_cierre: new Date().toISOString(),
      ...(notasCierre ? { descripcion: (ot.descripcion ? ot.descripcion + '\n\n[Cierre] ' : '[Cierre] ') + notasCierre } : {}),
    }).eq('id', id)

    setSaving(false)
    setCerrado(true)
    setTimeout(() => navigate('/tecnico/mis-ordenes'), 2000)
  }

  if (loading) {
    return (
      <Layout menuItems={MENU}>
        <div style={{ padding: '2rem', maxWidth: 700, margin: '0 auto' }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ height: 48, background: 'var(--navy-800)', borderRadius: 8, marginBottom: 10, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))}
        </div>
      </Layout>
    )
  }

  if (cerrado) {
    return (
      <Layout menuItems={MENU}>
        <div style={{ padding: '2rem', maxWidth: 600, margin: '0 auto', textAlign: 'center', paddingTop: '4rem' }}>
          <CheckCircle size={56} color="var(--green)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>Orden Cerrada</h2>
          <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-500)' }}>
            La OT fue marcada como cerrada. El Jefe Técnico la revisará para certificación.
          </p>
        </div>
      </Layout>
    )
  }

  if (!ot) {
    return (
      <Layout menuItems={MENU}>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-600)', fontFamily: 'Inter' }}>
          Orden no encontrada.
        </div>
      </Layout>
    )
  }

  const p = PRI[ot.prioridad] ?? PRI.media
  const yaCerrada = ['cerrada', 'certificada'].includes(ot.estado)
  const totalHoras = jornadas.reduce((acc, j) => acc + Number(j.horas), 0)

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 720, margin: '0 auto' }}>

        <button
          onClick={() => navigate('/tecnico/mis-ordenes')}
          style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter', fontSize: '0.8rem', marginBottom: 20 }}
        >
          <ArrowLeft size={15} /> Mis Ordenes
        </button>

        {/* Header OT */}
        <div style={{
          background: 'var(--navy-800)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderLeft: `3px solid ${p.border}`,
          borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-600)' }}>
              {ot.tipo}-{String(ot.numero).padStart(4, '0')}
            </span>
            <Badge variant={p.v}>{p.l}</Badge>
          </div>
          <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.1rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>{ot.titulo}</h1>
          <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', margin: 0 }}>{ot.sectores?.nombre} · {ot.descripcion}</p>
        </div>

        {yaCerrada ? (
          <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '2rem', textAlign: 'center' }}>
            <CheckCircle size={36} color="var(--green)" style={{ marginBottom: 10 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.9rem', color: 'var(--green)' }}>Esta orden ya fue cerrada</p>
          </div>
        ) : (
          <>
            {/* Jornadas registradas */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)' }}>
                  Mis Jornadas en esta OT
                </h3>
                <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                  Total: <strong style={{ color: 'var(--orange-400)' }}>{totalHoras}hs</strong>
                </span>
              </div>

              {jornadas.length === 0 ? (
                <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-700)', fontStyle: 'italic', marginBottom: '1rem' }}>
                  Sin jornadas registradas todavía
                </p>
              ) : (
                <div style={{ marginBottom: '1rem' }}>
                  {jornadas.map(j => (
                    <div key={j.id} style={{ display: 'flex', gap: 12, padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', width: 60 }}>
                        {new Date(j.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                      </span>
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--orange-400)', width: 40 }}>{j.horas}hs</span>
                      <span style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)' }}>{j.descripcion ?? '—'}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Agregar jornada rápida */}
              <form onSubmit={handleAgregarJornada} style={{ display: 'grid', gridTemplateColumns: '130px 80px 1fr auto', gap: 8, alignItems: 'end' }}>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Fecha</label>
                  <input type="date" value={jorFecha} onChange={e => setJorFecha(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Horas</label>
                  <input type="number" min="0.5" max="24" step="0.5" value={jorHoras} onChange={e => setJorHoras(e.target.value)} placeholder="8"
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ ...labelStyle, marginBottom: 4 }}>Nota</label>
                  <input value={jorDesc} onChange={e => setJorDesc(e.target.value)} placeholder="Trabajo realizado..."
                    style={{ width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.8rem', borderRadius: 8, padding: '0.5rem 0.7rem', outline: 'none' }} />
                </div>
                <button type="submit" disabled={savingJor || !jorHoras} className="prisma-btn-primary" style={{ height: 36, padding: '0 14px' }}>
                  <Plus size={14} />
                </button>
              </form>
            </div>

            {/* Fotos antes/después */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem' }}>
              <EvidenciasOT otId={id} />
            </div>

            {/* Cierre */}
            <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '1.5rem' }}>
              <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--green)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={16} /> Cerrar Orden de Trabajo
              </h3>
              <form onSubmit={handleCerrar} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>Notas de cierre (opcional)</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: 100, resize: 'vertical' }}
                    value={notasCierre}
                    onChange={e => setNotasCierre(e.target.value)}
                    placeholder="Observaciones finales, materiales usados, recomendaciones..."
                  />
                </div>

                <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.12)', borderRadius: 8, padding: '0.75rem', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)' }}>
                  Al cerrar la OT, el Jefe Técnico Trexon recibirá la notificación para revisión y certificación.
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => navigate('/tecnico/mis-ordenes')}
                    style={{ padding: '0.6rem 1.25rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-400)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.82rem', cursor: 'pointer' }}>
                    Cancelar
                  </button>
                  <button type="submit" disabled={saving}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '0.6rem 1.5rem', borderRadius: 8, border: 'none',
                      background: 'var(--green)', color: '#fff',
                      fontFamily: 'Inter', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                      opacity: saving ? 0.7 : 1,
                    }}>
                    {saving ? (
                      <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                    ) : (
                      <><CheckCircle size={15} /> Confirmar Cierre</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
