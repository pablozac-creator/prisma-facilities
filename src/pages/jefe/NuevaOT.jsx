import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle, FileText, Map, ArrowLeft, Save , LayoutDashboard, CalendarDays, BarChart2 } from 'lucide-react'
import Layout from '../../components/Layout'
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

const labelStyle = { fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-400)', display: 'block', marginBottom: 6 }
const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)',
  color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.85rem',
  borderRadius: 8, padding: '0.6rem 0.875rem', outline: 'none',
}

export default function NuevaOT() {
  const { instalacion } = useInstalacion()
  const sectores = instalacion?.sectores ?? []
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [tipo, setTipo] = useState('OT')
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [prioridad, setPrioridad] = useState('media')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!titulo.trim()) { setError('El título es obligatorio'); return }
    setSaving(true)
    setError('')

    // Obtener siguiente numero
    const { data: ultimas } = await supabase
      .from('ordenes_trabajo')
      .select('numero')
      .eq('instalacion_id', instalacion.id)
      .eq('tipo', tipo)
      .order('numero', { ascending: false })
      .limit(1)

    const siguiente = ((ultimas?.[0]?.numero) ?? 0) + 1

    const payload = {
      instalacion_id: instalacion.id,
      tipo,
      numero: siguiente,
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      sector_id: sectorId || null,
      prioridad,
      estado: 'pendiente',
      solicitado_por: profile.id,
      ...(tipo === 'OTA' ? { presupuesto_estado: 'pendiente' } : {}),
    }

    const { data, error: err } = await supabase.from('ordenes_trabajo').insert(payload).select('id').single()
    setSaving(false)
    if (err) { setError(err.message); return }
    navigate(`/jefe/ordenes/${data.id}`)
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 700, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
          <button
            onClick={() => navigate('/jefe/ordenes')}
            style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter', fontSize: '0.8rem' }}
          >
            <ArrowLeft size={16} /> Volver
          </button>
        </div>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Nueva Orden de Trabajo
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '2rem' }}>
          {instalacion?.nombre}
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            {/* Tipo */}
            <div>
              <label style={labelStyle}>Tipo de orden</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['OT', 'OTA'].map(t => (
                  <button
                    key={t} type="button"
                    onClick={() => setTipo(t)}
                    style={{
                      flex: 1, padding: '0.6rem', borderRadius: 8, border: '1px solid',
                      borderColor: tipo === t ? 'var(--orange-500)' : 'rgba(255,255,255,0.08)',
                      background: tipo === t ? 'rgba(232,114,26,0.12)' : 'var(--navy-700)',
                      color: tipo === t ? 'var(--orange-500)' : 'var(--gray-500)',
                      fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    {t === 'OT' ? 'OT — Orden de Trabajo' : 'OTA — Orden Adicional'}
                  </button>
                ))}
              </div>
              {tipo === 'OTA' && (
                <p style={{ fontFamily: 'Inter', fontSize: '0.73rem', color: 'var(--yellow)', marginTop: 8 }}>
                  Las OTA requieren aprobacion de presupuesto por parte del cliente antes de ejecutarse.
                </p>
              )}
            </div>

            {/* Titulo */}
            <div>
              <label style={labelStyle}>Título <span style={{ color: 'var(--red)' }}>*</span></label>
              <input
                style={inputStyle}
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Descripción corta de la tarea"
                required
              />
            </div>

            {/* Descripcion */}
            <div>
              <label style={labelStyle}>Descripción detallada</label>
              <textarea
                style={{ ...inputStyle, minHeight: 100, resize: 'vertical' }}
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Detalle del trabajo a realizar, observaciones, materiales necesarios..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {/* Sector */}
              <div>
                <label style={labelStyle}>Sector</label>
                <select
                  style={{ ...inputStyle, cursor: 'pointer' }}
                  value={sectorId}
                  onChange={e => setSectorId(e.target.value)}
                >
                  <option value="">Sin sector asignado</option>
                  {(sectores ?? []).map(s => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
              </div>

              {/* Prioridad */}
              <div>
                <label style={labelStyle}>Prioridad</label>
                <select
                  style={{ ...inputStyle, cursor: 'pointer' }}
                  value={prioridad}
                  onChange={e => setPrioridad(e.target.value)}
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </select>
              </div>
            </div>

            {error && (
              <div style={{ padding: '0.6rem 0.875rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--red)' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
              <button type="button" onClick={() => navigate('/jefe/ordenes')}
                style={{ padding: '0.6rem 1.25rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-400)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.82rem', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button type="submit" className="prisma-btn-primary" disabled={saving} style={{ minWidth: 140 }}>
                {saving ? (
                  <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                ) : (
                  <><Save size={14} /> Crear {tipo}</>
                )}
              </button>
            </div>

          </div>
        </form>
      </div>
    </Layout>
  )
}
