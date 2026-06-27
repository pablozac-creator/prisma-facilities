import { useEffect, useState } from 'react'
import { ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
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

const DIAS = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado']
const DIAS_KEYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']

const EST = {
  pendiente:   { v: 'warning', l: 'Pendiente' },
  asignada:    { v: 'info',    l: 'Asignada' },
  en_progreso: { v: 'orange',  l: 'En Prog.' },
  cerrada:     { v: 'success', l: 'Cerrada' },
}

function getLunes(offset = 0) {
  const now = new Date()
  const day = now.getDay() || 7
  const lunes = new Date(now)
  lunes.setDate(now.getDate() - day + 1 + offset * 7)
  lunes.setHours(0, 0, 0, 0)
  return lunes
}

export default function ProgramacionSemanal() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const [semanaOffset, setSemanaOffset] = useState(0)
  const [programacion, setProgramacion] = useState([])
  const [otsDisponibles, setOtsDisponibles] = useState([])
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(null)
  const [otSel, setOtSel] = useState('')
  const [saving, setSaving] = useState(false)

  const lunes = getLunes(semanaOffset)
  const semanaLabel = lunes.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })

  useEffect(() => { if (instalacion?.id) { fetchProgramacion(); fetchOts() } }, [instalacion?.id, semanaOffset])

  async function fetchProgramacion() {
    setLoading(true)
    const { data } = await supabase
      .from('programacion_semanal')
      .select('id, dia_semana, notas, ot_id, ordenes_trabajo(tipo, numero, titulo, estado)')
      .eq('instalacion_id', instalacion.id)
      .eq('semana_inicio', lunes.toISOString().split('T')[0])
    setProgramacion(data ?? [])
    setLoading(false)
  }

  async function fetchOts() {
    const { data } = await supabase
      .from('ordenes_trabajo')
      .select('id, tipo, numero, titulo, estado')
      .eq('instalacion_id', instalacion.id)
      .in('estado', ['pendiente', 'asignada', 'en_progreso'])
      .order('created_at', { ascending: false })
    setOtsDisponibles(data ?? [])
  }

  function otDelDia(diaKey) {
    const entry = programacion.find(p => p.dia_semana === diaKey)
    return entry ?? null
  }

  async function handleAsignar(diaKey) {
    if (!otSel) return
    setSaving(true)
    const existing = otDelDia(diaKey)
    if (existing) {
      await supabase.from('programacion_semanal').update({ ot_id: otSel }).eq('id', existing.id)
    } else {
      await supabase.from('programacion_semanal').insert({
        instalacion_id: instalacion.id,
        semana_inicio: lunes.toISOString().split('T')[0],
        dia_semana: diaKey,
        ot_id: otSel,
        creado_por: profile.id,
      })
    }
    setEditando(null)
    setOtSel('')
    await fetchProgramacion()
    setSaving(false)
  }

  async function handleQuitar(id) {
    await supabase.from('programacion_semanal').delete().eq('id', id)
    setProgramacion(prev => prev.filter(p => p.id !== id))
  }

  return (
    <Layout menuItems={MENU_RESP}>
      <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Programacion Semanal
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>{instalacion?.nombre}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => setSemanaOffset(v => v - 1)}
              style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-400)', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-300)', minWidth: 200, textAlign: 'center' }}>
              Semana del {semanaLabel}
            </span>
            <button onClick={() => setSemanaOffset(v => v + 1)}
              style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-400)', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Grilla semanal */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.75rem' }}>
          {DIAS.map((dia, i) => {
            const diaKey = DIAS_KEYS[i]
            const prog = otDelDia(diaKey)
            const fechaDia = new Date(lunes); fechaDia.setDate(lunes.getDate() + i)
            const isHoy = fechaDia.toDateString() === new Date().toDateString()
            const esEditando = editando === diaKey
            const ot = prog?.ordenes_trabajo
            const e = ot ? EST[ot.estado] : null

            return (
              <div key={dia} style={{
                background: isHoy ? 'rgba(232,114,26,0.06)' : 'var(--navy-800)',
                border: `1px solid ${isHoy ? 'rgba(232,114,26,0.25)' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: 10, padding: '0.875rem', minHeight: 160,
              }}>
                {/* Header día */}
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ fontFamily: 'Montserrat', fontSize: '0.75rem', fontWeight: 700, color: isHoy ? 'var(--orange-400)' : 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{dia}</div>
                  <div style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-700)' }}>
                    {fechaDia.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                  </div>
                </div>

                {/* Contenido */}
                {loading ? (
                  <div style={{ height: 60, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
                ) : prog && !esEditando ? (
                  <div>
                    <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, padding: '0.6rem 0.75rem', marginBottom: 6 }}>
                      <div style={{ fontFamily: 'Montserrat', fontSize: '0.65rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: 3 }}>
                        {ot?.tipo}-{String(ot?.numero ?? 0).padStart(4, '0')}
                      </div>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-300)', lineHeight: 1.4, marginBottom: 5 }}>
                        {ot?.titulo?.slice(0, 50)}{(ot?.titulo?.length ?? 0) > 50 ? '...' : ''}
                      </div>
                      {e && <Badge variant={e.v}>{e.l}</Badge>}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => { setEditando(diaKey); setOtSel(prog.ot_id) }}
                        style={{ flex: 1, padding: '3px 6px', background: 'none', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-600)', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.65rem', cursor: 'pointer' }}>
                        Cambiar
                      </button>
                      <button onClick={() => handleQuitar(prog.id)}
                        style={{ padding: '3px 6px', background: 'none', border: '1px solid rgba(239,68,68,0.2)', color: 'var(--red)', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.65rem', cursor: 'pointer' }}>
                        ✕
                      </button>
                    </div>
                  </div>
                ) : esEditando ? (
                  <div>
                    <select
                      value={otSel}
                      onChange={e => setOtSel(e.target.value)}
                      style={{ width: '100%', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.72rem', borderRadius: 6, padding: '0.4rem', marginBottom: 6, outline: 'none' }}
                    >
                      <option value="">— OT —</option>
                      {otsDisponibles.map(o => (
                        <option key={o.id} value={o.id}>{o.tipo}-{String(o.numero).padStart(4,'0')} · {o.titulo.slice(0,30)}</option>
                      ))}
                    </select>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => handleAsignar(diaKey)} disabled={!otSel || saving}
                        style={{ flex: 1, padding: '4px', background: 'var(--orange-500)', border: 'none', color: '#fff', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.68rem', fontWeight: 600, cursor: 'pointer' }}>
                        OK
                      </button>
                      <button onClick={() => { setEditando(null); setOtSel('') }}
                        style={{ padding: '4px 8px', background: 'none', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-600)', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.68rem', cursor: 'pointer' }}>
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditando(diaKey)}
                    style={{ width: '100%', height: 60, background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: 8, color: 'var(--gray-700)', fontFamily: 'Inter', fontSize: '0.72rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    onMouseEnter={ev => ev.currentTarget.style.borderColor = 'rgba(232,114,26,0.3)'}
                    onMouseLeave={ev => ev.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
                  >
                    <Plus size={12} /> Asignar OT
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* OTs disponibles */}
        <div style={{ marginTop: '1.5rem', background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
          <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
            OTs disponibles para programar ({otsDisponibles.length})
          </h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {otsDisponibles.slice(0, 10).map(o => {
              const e = EST[o.estado] ?? EST.pendiente
              return (
                <div key={o.id} style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, padding: '0.5rem 0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: 'var(--gray-600)' }}>{o.tipo}-{String(o.numero).padStart(4,'0')}</span>
                  <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-400)' }}>{o.titulo.slice(0, 30)}{o.titulo.length > 30 ? '...' : ''}</span>
                  <Badge variant={e.v}>{e.l}</Badge>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Layout>
  )
}
