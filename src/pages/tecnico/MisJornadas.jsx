import { useEffect, useState } from 'react'
import { ClipboardList, Clock, Plus, Trash2, Calendar } from 'lucide-react'
import Layout from '../../components/Layout'
import { useInstalacion } from '../../context/InstalacionContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/tecnico',             label: 'Dashboard',    icon: ClipboardList },
  { path: '/tecnico/mis-ordenes', label: 'Mis Ordenes',  icon: ClipboardList },
  { path: '/tecnico/jornadas',    label: 'Mis Jornadas', icon: Clock },
]

const labelStyle = { fontFamily: 'Inter', fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-500)', display: 'block', marginBottom: 5 }

export default function MisJornadas() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const [jornadas, setJornadas] = useState([])
  const [ots, setOts] = useState([])
  const [loading, setLoading] = useState(true)

  // Form nueva jornada
  const [otId, setOtId] = useState('')
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [horas, setHoras] = useState('')
  const [desc, setDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (profile?.id) { fetchJornadas(); fetchOts() } }, [profile?.id])

  async function fetchJornadas() {
    setLoading(true)
    const { data } = await supabase
      .from('jornadas')
      .select('id, fecha, horas, descripcion, ot_id, ordenes_trabajo(tipo, numero, titulo)')
      .eq('tecnico_id', profile.id)
      .order('fecha', { ascending: false })
      .limit(60)
    setJornadas(data ?? [])
    setLoading(false)
  }

  async function fetchOts() {
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id, tipo, numero, titulo')
      .eq('asignado_a', profile.id)
      .in('estado', ['asignada', 'en_progreso'])
    setOts(data ?? [])
  }

  async function handleAgregar(e) {
    e.preventDefault()
    if (!horas || !otId) { setError('Seleccioná una OT e ingresá las horas'); return }
    setSaving(true)
    setError('')
    const { error: err } = await supabase.from('jornadas').insert({
      ot_id: otId,
      tecnico_id: profile.id,
      instalacion_id: instalacion.id,
      fecha,
      horas: parseFloat(horas),
      descripcion: desc || null,
    })
    setSaving(false)
    if (err) { setError(err.message); return }
    setHoras('')
    setDesc('')
    await fetchJornadas()
  }

  async function eliminar(id) {
    await supabase.from('jornadas').delete().eq('id', id)
    setJornadas(prev => prev.filter(j => j.id !== id))
  }

  // Agrupar por semana
  function semanaLabel(fechaStr) {
    const d = new Date(fechaStr + 'T12:00:00')
    const startOfWeek = new Date(d)
    startOfWeek.setDate(d.getDate() - d.getDay() + 1)
    return startOfWeek.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  }

  const semanas = {}
  jornadas.forEach(j => {
    const s = semanaLabel(j.fecha)
    if (!semanas[s]) semanas[s] = []
    semanas[s].push(j)
  })

  const totalHorasMes = jornadas
    .filter(j => new Date(j.fecha + 'T12:00:00').getMonth() === new Date().getMonth())
    .reduce((acc, j) => acc + Number(j.horas), 0)

  const inputStyle = { width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.55rem 0.75rem', outline: 'none' }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 820, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Mis Jornadas
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre} · <strong style={{ color: 'var(--orange-400)' }}>{totalHorasMes}hs</strong> este mes
            </p>
          </div>
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.6rem 1rem', textAlign: 'center' }}>
            <div style={{ fontFamily: 'Montserrat', fontSize: '1.5rem', fontWeight: 800, color: 'var(--orange-500)' }}>{totalHorasMes}</div>
            <div style={{ fontFamily: 'Inter', fontSize: '0.65rem', color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>hs mes</div>
          </div>
        </div>

        {/* Form nueva jornada */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-300)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={14} /> Registrar Jornada
          </h3>
          <form onSubmit={handleAgregar} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>OT asignada</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={otId} onChange={e => setOtId(e.target.value)} required>
                <option value="">— Seleccionar OT —</option>
                {ots.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.tipo}-{String(o.numero).padStart(4, '0')} · {o.titulo.slice(0, 40)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Fecha</label>
              <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Horas</label>
              <input type="number" min="0.5" max="24" step="0.5" value={horas} onChange={e => setHoras(e.target.value)} placeholder="8" style={inputStyle} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Descripción del trabajo</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Tareas realizadas en esta jornada..." style={{ ...inputStyle, flex: 1 }} />
                <button type="submit" className="prisma-btn-primary" disabled={saving} style={{ whiteSpace: 'nowrap', minWidth: 100 }}>
                  {saving ? '...' : <><Plus size={13} /> Agregar</>}
                </button>
              </div>
            </div>
            {error && <div style={{ gridColumn: '1 / -1', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--red)' }}>{error}</div>}
          </form>
        </div>

        {/* Historial agrupado por semana */}
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 72, background: 'var(--navy-800)', borderRadius: 10, marginBottom: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : Object.keys(semanas).length === 0 ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '2.5rem', textAlign: 'center' }}>
            <Calendar size={36} color="var(--gray-700)" style={{ marginBottom: 10 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>Sin jornadas registradas todavía</p>
          </div>
        ) : Object.entries(semanas).map(([semana, items]) => {
          const totalSemana = items.reduce((acc, j) => acc + Number(j.horas), 0)
          return (
            <div key={semana} style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Semana del {semana}
                </span>
                <span style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: 'var(--orange-400)' }}>{totalSemana}hs</span>
              </div>
              <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, overflow: 'hidden' }}>
                {items.map((j, idx) => (
                  <div key={j.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.75rem 1rem', borderBottom: idx < items.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                    <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', width: 46, flexShrink: 0 }}>
                      {new Date(j.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                    </span>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--orange-400)', width: 40, flexShrink: 0 }}>{j.horas}hs</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', marginBottom: 1 }}>
                        {j.ordenes_trabajo?.tipo}-{String(j.ordenes_trabajo?.numero ?? 0).padStart(4, '0')} · <span style={{ color: 'var(--gray-500)' }}>{j.ordenes_trabajo?.titulo?.slice(0, 50)}</span>
                      </div>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {j.descripcion ?? '—'}
                      </div>
                    </div>
                    <button onClick={() => eliminar(j.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--gray-700)', cursor: 'pointer', padding: 4, flexShrink: 0 }}
                      onMouseEnter={ev => ev.currentTarget.style.color = 'var(--red)'}
                      onMouseLeave={ev => ev.currentTarget.style.color = 'var(--gray-700)'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
