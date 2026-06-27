import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, ArrowLeft, Save } from 'lucide-react'
import Layout from '../../components/Layout'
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

const labelStyle = { fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-400)', display: 'block', marginBottom: 6 }
const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)',
  color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.85rem',
  borderRadius: 8, padding: '0.6rem 0.875rem', outline: 'none',
}

export default function SolicitarOT() {
  const { instalacion } = useInstalacion()
  const sectores = instalacion?.sectores ?? []
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [prioridad, setPrioridad] = useState('media')
  const [horasEstimadas, setHorasEstimadas] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!titulo.trim()) { setError('El título es obligatorio'); return }
    setSaving(true)
    setError('')

    const { data: ultimas } = await supabase
      .from('ordenes_trabajo')
      .select('numero')
      .eq('instalacion_id', instalacion.id)
      .eq('tipo', 'OT')
      .order('numero', { ascending: false })
      .limit(1)

    const siguiente = ((ultimas?.[0]?.numero) ?? 0) + 1

    const { error: err } = await supabase.from('ordenes_trabajo').insert({
      instalacion_id: instalacion.id,
      tipo: 'OT',
      numero: siguiente,
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      sector_id: sectorId || null,
      prioridad,
      estado: 'pendiente',
      solicitado_por: profile.id,
      horas_estimadas: horasEstimadas ? parseFloat(horasEstimadas) : null,
    })

    setSaving(false)
    if (err) { setError(err.message); return }
    setSuccess(true)
    setTimeout(() => navigate('/cliente'), 2000)
  }

  if (success) {
    return (
      <Layout menuItems={MENU_RESP}>
        <div style={{ padding: '2rem', maxWidth: 600, margin: '0 auto', textAlign: 'center', paddingTop: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
          <h2 style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>OT Enviada</h2>
          <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-500)' }}>
            Tu solicitud fue registrada. El equipo Trexon la revisará y asignará un técnico.
          </p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout menuItems={MENU_RESP}>
      <div style={{ padding: '2rem', maxWidth: 680, margin: '0 auto' }}>

        <button
          onClick={() => navigate('/cliente')}
          style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter', fontSize: '0.8rem', marginBottom: 20 }}
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Solicitar Orden de Trabajo
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '2rem' }}>
          {instalacion?.nombre} · La OT será revisada y asignada por el equipo Trexon
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            <div>
              <label style={labelStyle}>Título de la solicitud <span style={{ color: 'var(--red)' }}>*</span></label>
              <input
                style={inputStyle}
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ej: Falla en compresor sala DMP"
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Descripción detallada</label>
              <textarea
                style={{ ...inputStyle, minHeight: 120, resize: 'vertical' }}
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Describa el problema, ubicación exacta, síntomas observados, urgencia..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Sector / Área</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={sectorId} onChange={e => setSectorId(e.target.value)}>
                  <option value="">— Seleccionar sector —</option>
                  {(sectores ?? []).map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Prioridad percibida</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={prioridad} onChange={e => setPrioridad(e.target.value)}>
                  <option value="baja">Baja — sin urgencia</option>
                  <option value="media">Media — dentro del plan</option>
                  <option value="alta">Alta — afecta operación</option>
                  <option value="urgente">Urgente — parada de planta</option>
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Tiempo estimado de trabajo (horas)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                style={{ ...inputStyle, width: '50%' }}
                value={horasEstimadas}
                onChange={e => setHorasEstimadas(e.target.value)}
                placeholder="Ej: 4"
              />
              <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)', display: 'block', marginTop: 4 }}>
                Estimación MSU — el técnico registrará las horas reales al cerrar la OT
              </span>
            </div>

            <div style={{ background: 'rgba(232,114,26,0.06)', border: '1px solid rgba(232,114,26,0.15)', borderRadius: 8, padding: '0.875rem' }}>
              <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)', margin: 0 }}>
                <strong style={{ color: 'var(--orange-400)' }}>Nota:</strong> Esta solicitud es para trabajos incluidos en el contrato de mantenimiento. Si requiere materiales o trabajos adicionales, use <strong>Solicitar OTA</strong>.
              </p>
            </div>

            {error && (
              <div style={{ padding: '0.6rem 0.875rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--red)' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => navigate('/cliente')}
                style={{ padding: '0.6rem 1.25rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-400)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.82rem', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button type="submit" className="prisma-btn-primary" disabled={saving} style={{ minWidth: 160 }}>
                {saving ? (
                  <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                ) : (
                  <><Save size={14} /> Enviar Solicitud</>
                )}
              </button>
            </div>

          </div>
        </form>
      </div>
    </Layout>
  )
}
