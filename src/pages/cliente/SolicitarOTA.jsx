import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList, CheckCircle, FileCheck, Plus, CalendarDays, ArrowLeft, Save,
  Wrench, Users, Truck, HardHat, DollarSign, ChevronDown, ChevronUp,
} from 'lucide-react'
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
const MENU_GER = [
  { path: '/cliente',               label: 'Dashboard',        icon: ClipboardList },
  { path: '/cliente/seguimiento',   label: 'Seguimiento OTs',  icon: FileCheck },
  { path: '/cliente/solicitar-ota', label: 'Solicitar OTA',    icon: Plus },
  { path: '/cliente/certificaciones',label: 'Certificaciones', icon: FileCheck },
]

const TIPOS_OTA = [
  { v: 'ejecucion_obras',        l: 'Ejecución de obras',             icon: Wrench,    desc: 'Trabajos de construcción, instalación o modificación de infraestructura' },
  { v: 'contratacion_personal',  l: 'Contratación de personal',       icon: Users,     desc: 'Personal especializado fuera del equipo Trexon habitual' },
  { v: 'alquiler_equipos',       l: 'Alquiler de equipos',            icon: Truck,     desc: 'Maquinaria, herramientas o equipos especiales temporales' },
  { v: 'otro',                   l: 'Otro',                           icon: HardHat,   desc: 'Cualquier otro servicio adicional fuera del contrato base' },
]

const labelStyle = {
  fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 600,
  color: 'var(--gray-400)', display: 'block', marginBottom: 6,
}
const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)',
  color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.85rem',
  borderRadius: 8, padding: '0.6rem 0.875rem', outline: 'none',
}
const numInput = {
  ...inputStyle,
  textAlign: 'right',
}

function moneda(v) {
  const n = parseFloat(v) || 0
  return n === 0 ? '' : `$${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function SolicitarOTA() {
  const { instalacion } = useInstalacion()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const sectores = instalacion?.sectores ?? []
  const esResp = ['cliente_responsable', 'admin'].includes(profile?.rol)
  const menu = esResp ? MENU_RESP : MENU_GER

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [prioridad, setPrioridad] = useState('media')
  const [subtipoOta, setSubtipoOta] = useState('ejecucion_obras')
  const [showPresup, setShowPresup] = useState(false)

  // Presupuesto estimado (opcional, referencial)
  const [phh, setPhh] = useState('')
  const [pmat, setPmat] = useState('')
  const [pequip, setPequip] = useState('')
  const [plog, setPlog] = useState('')
  const [ppers, setPpers] = useState('')
  const [potros, setPotros] = useState('')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const subtotal = [phh, pmat, pequip, plog, ppers, potros].reduce((acc, v) => acc + (parseFloat(v) || 0), 0)
  const tipoSel = TIPOS_OTA.find(t => t.v === subtipoOta)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!titulo.trim()) { setError('El título es obligatorio'); return }
    setSaving(true)
    setError('')

    const { data: ultimas } = await supabase
      .from('ordenes_trabajo')
      .select('numero')
      .eq('instalacion_id', instalacion.id)
      .eq('tipo', 'OTA')
      .order('numero', { ascending: false })
      .limit(1)

    const siguiente = ((ultimas?.[0]?.numero) ?? 0) + 1

    const payload = {
      instalacion_id: instalacion.id,
      tipo: 'OTA',
      numero: siguiente,
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      sector_id: sectorId || null,
      prioridad,
      estado: 'pendiente',
      presupuesto_estado: 'pendiente',
      solicitado_por: profile.id,
      subtipo_ota: subtipoOta,
    }

    if (showPresup) {
      Object.assign(payload, {
        presupuesto_hh:          parseFloat(phh)    || 0,
        presupuesto_materiales:  parseFloat(pmat)   || 0,
        presupuesto_equipos:     parseFloat(pequip) || 0,
        presupuesto_logistica:   parseFloat(plog)   || 0,
        presupuesto_personal:    parseFloat(ppers)  || 0,
        presupuesto_otros:       parseFloat(potros) || 0,
      })
    }

    const { error: err } = await supabase.from('ordenes_trabajo').insert(payload)
    setSaving(false)
    if (err) { setError(err.message); return }
    setSuccess(true)
    setTimeout(() => navigate('/cliente'), 2500)
  }

  if (success) {
    return (
      <Layout menuItems={menu}>
        <div style={{ padding: '2rem', maxWidth: 600, margin: '0 auto', textAlign: 'center', paddingTop: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
          <h2 style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>OTA Enviada</h2>
          <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-500)' }}>
            Tu solicitud fue registrada como <strong>{tipoSel?.l}</strong>. El equipo Trexon preparará un presupuesto para tu aprobación.
          </p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout menuItems={menu}>
      <div style={{ padding: '2rem', maxWidth: 720, margin: '0 auto' }}>

        <button onClick={() => navigate('/cliente')}
          style={{ background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter', fontSize: '0.8rem', marginBottom: 20 }}>
          <ArrowLeft size={15} /> Volver
        </button>

        <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          Solicitar OTA
        </h1>
        <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)', marginBottom: '1.75rem' }}>
          {instalacion?.nombre} · Trabajo adicional fuera de contrato base
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Tipo de OTA */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem' }}>
            <label style={{ ...labelStyle, marginBottom: '0.875rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Tipo de Trabajo Adicional <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {TIPOS_OTA.map(t => {
                const Icon = t.icon
                const sel = subtipoOta === t.v
                return (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setSubtipoOta(t.v)}
                    style={{
                      padding: '0.875rem', borderRadius: 9, cursor: 'pointer', textAlign: 'left',
                      background: sel ? 'rgba(232,114,26,0.1)' : 'var(--navy-700)',
                      border: sel ? '1px solid rgba(232,114,26,0.35)' : '1px solid rgba(255,255,255,0.07)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <Icon size={16} color={sel ? 'var(--orange-500)' : 'var(--gray-600)'} />
                      <span style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: sel ? 'var(--orange-400)' : 'var(--gray-300)' }}>
                        {t.l}
                      </span>
                    </div>
                    <span style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-600)', lineHeight: 1.4 }}>
                      {t.desc}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Datos principales */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>

            <div>
              <label style={labelStyle}>Descripción del trabajo adicional <span style={{ color: 'var(--red)' }}>*</span></label>
              <input
                style={inputStyle} value={titulo} onChange={e => setTitulo(e.target.value)}
                placeholder="Ej: Instalación de nueva línea de vapor, reemplazo de bomba hidráulica..."
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Detalle y justificación</label>
              <textarea
                style={{ ...inputStyle, minHeight: 120, resize: 'vertical' }}
                value={descripcion} onChange={e => setDescripcion(e.target.value)}
                placeholder="Describa qué se necesita, por qué no está cubierto por el contrato base, marcas o especificaciones preferidas..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Sector / Área</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={sectorId} onChange={e => setSectorId(e.target.value)}>
                  <option value="">— Seleccionar sector —</option>
                  {sectores.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Urgencia</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={prioridad} onChange={e => setPrioridad(e.target.value)}>
                  <option value="baja">Baja — planificable</option>
                  <option value="media">Media — próximas semanas</option>
                  <option value="alta">Alta — esta semana</option>
                  <option value="urgente">Urgente — inmediato</option>
                </select>
              </div>
            </div>
          </div>

          {/* Estimación de presupuesto referencial (opcional) */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, overflow: 'hidden' }}>
            <button
              type="button"
              onClick={() => setShowPresup(v => !v)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '1.1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={15} color="var(--gray-400)" />
                <span style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-300)' }}>
                  Estimación de presupuesto referencial
                </span>
                <span style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)' }}>(opcional)</span>
              </div>
              {showPresup ? <ChevronUp size={16} color="var(--gray-600)" /> : <ChevronDown size={16} color="var(--gray-600)" />}
            </button>

            {showPresup && (
              <div style={{ padding: '0 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.875rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <p style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', marginTop: '1rem', lineHeight: 1.6 }}>
                  Completar si tenés una estimación aproximada. Trexon elaborará el presupuesto definitivo con detalle.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                  {[
                    { l: 'Mano de obra (HH)', v: phh, set: setPhh, ph: 'Ej: 150000' },
                    { l: 'Materiales', v: pmat, set: setPmat, ph: 'Ej: 280000' },
                    { l: 'Alquiler de equipos', v: pequip, set: setPequip, ph: 'Ej: 80000' },
                    { l: 'Gastos logísticos', v: plog, set: setPlog, ph: 'Ej: 25000' },
                    { l: 'Personal especializado / servicio tercerizado', v: ppers, set: setPpers, ph: 'Ej: 120000' },
                    { l: 'Otros gastos', v: potros, set: setPotros, ph: 'Ej: 15000' },
                  ].map(({ l, v, set, ph }) => (
                    <div key={l}>
                      <label style={{ ...labelStyle, fontSize: '0.72rem' }}>{l}</label>
                      <input
                        type="number" min="0" step="100"
                        style={numInput} value={v} onChange={e => set(e.target.value)}
                        placeholder={ph}
                      />
                    </div>
                  ))}
                </div>

                {subtotal > 0 && (
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.875rem 1rem',
                    background: 'rgba(232,114,26,0.08)', border: '1px solid rgba(232,114,26,0.2)',
                    borderRadius: 8,
                  }}>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-300)' }}>
                      Subtotal estimado
                    </span>
                    <span style={{ fontFamily: 'Montserrat', fontSize: '1.1rem', fontWeight: 800, color: 'var(--orange-500)' }}>
                      ${subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>
            )}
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
            <button type="submit" className="prisma-btn-primary" disabled={saving} style={{ minWidth: 180 }}>
              {saving
                ? <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                : <><Save size={14} /> Enviar Solicitud OTA</>
              }
            </button>
          </div>
        </form>
      </div>
    </Layout>
  )
}
