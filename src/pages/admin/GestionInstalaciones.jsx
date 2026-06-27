import { useEffect, useState } from 'react'
import { Building2, UserCog, Plus, Edit2, Check, X, MapPin } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/admin',               label: 'Dashboard',     icon: Building2 },
  { path: '/admin/instalaciones', label: 'Instalaciones', icon: Building2 },
  { path: '/admin/usuarios',      label: 'Usuarios',      icon: UserCog },
]

const inputStyle = { width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.55rem 0.75rem', outline: 'none' }
const labelStyle = { fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gray-500)', display: 'block', marginBottom: 4 }

export default function GestionInstalaciones() {
  const [instalaciones, setInstalaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [editData, setEditData] = useState({})
  const [form, setForm] = useState({ nombre: '', cliente: '', ubicacion: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchInstalaciones() }, [])

  async function fetchInstalaciones() {
    setLoading(true)
    const { data } = await supabase
      .from('instalaciones')
      .select('id, nombre, cliente, ubicacion, estado, created_at')
      .order('created_at', { ascending: false })
    setInstalaciones(data ?? [])
    setLoading(false)
  }

  async function handleCrear(e) {
    e.preventDefault()
    if (!form.nombre.trim() || !form.cliente.trim()) return
    setSaving(true)
    await supabase.from('instalaciones').insert({
      nombre: form.nombre.trim(),
      cliente: form.cliente.trim(),
      ubicacion: form.ubicacion.trim() || null,
      estado: 'activa',
    })
    setForm({ nombre: '', cliente: '', ubicacion: '' })
    setShowForm(false)
    await fetchInstalaciones()
    setSaving(false)
  }

  async function handleGuardar(id) {
    setSaving(true)
    await supabase.from('instalaciones').update({
      nombre: editData.nombre,
      cliente: editData.cliente,
      ubicacion: editData.ubicacion || null,
      estado: editData.estado,
    }).eq('id', id)
    setEditandoId(null)
    await fetchInstalaciones()
    setSaving(false)
  }

  async function toggleEstado(inst) {
    await supabase.from('instalaciones').update({
      estado: inst.estado === 'activa' ? 'inactiva' : 'activa',
    }).eq('id', inst.id)
    await fetchInstalaciones()
  }

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>Instalaciones</h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>{instalaciones.length} instalaciones registradas</p>
          </div>
          <button className="prisma-btn-primary" onClick={() => setShowForm(v => !v)}>
            <Plus size={14} /> Nueva Instalación
          </button>
        </div>

        {/* Form nueva */}
        {showForm && (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)', marginBottom: '1rem' }}>Nueva Instalación</h3>
            <form onSubmit={handleCrear} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.875rem' }}>
              <div>
                <label style={labelStyle}>Nombre <span style={{ color: 'var(--red)' }}>*</span></label>
                <input value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Planta MSU AGRO" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Cliente <span style={{ color: 'var(--red)' }}>*</span></label>
                <input value={form.cliente} onChange={e => setForm(p => ({ ...p, cliente: e.target.value }))} placeholder="MSU AGRO S.A." style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Ubicación</label>
                <input value={form.ubicacion} onChange={e => setForm(p => ({ ...p, ubicacion: e.target.value }))} placeholder="Provincia de Buenos Aires" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowForm(false)}
                  style={{ padding: '0.55rem 1.25rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-500)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" className="prisma-btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Crear Instalación'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lista */}
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} style={{ height: 96, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 10, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : instalaciones.map(inst => {
          const isEdit = editandoId === inst.id
          return (
            <div key={inst.id} style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem 1.5rem', marginBottom: 10 }}>
              {isEdit ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.875rem', alignItems: 'end' }}>
                  <div>
                    <label style={labelStyle}>Nombre</label>
                    <input value={editData.nombre} onChange={e => setEditData(p => ({ ...p, nombre: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Cliente</label>
                    <input value={editData.cliente} onChange={e => setEditData(p => ({ ...p, cliente: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Ubicación</label>
                    <input value={editData.ubicacion} onChange={e => setEditData(p => ({ ...p, ubicacion: e.target.value }))} style={inputStyle} />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => handleGuardar(inst.id)} disabled={saving}
                      style={{ padding: '0.5rem 0.875rem', background: 'var(--orange-500)', border: 'none', color: '#fff', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Check size={14} />
                    </button>
                    <button onClick={() => setEditandoId(null)}
                      style={{ padding: '0.5rem 0.875rem', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-500)', borderRadius: 8, cursor: 'pointer' }}>
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(232,114,26,0.1)', border: '1px solid rgba(232,114,26,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Building2 size={20} color="var(--orange-500)" />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontFamily: 'Montserrat', fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>{inst.nombre}</span>
                        <Badge variant={inst.estado === 'activa' ? 'success' : 'neutral'}>{inst.estado}</Badge>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)' }}>{inst.cliente}</span>
                        {inst.ubicacion && (
                          <span style={{ fontFamily: 'Inter', fontSize: '0.73rem', color: 'var(--gray-700)', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <MapPin size={11} /> {inst.ubicacion}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => toggleEstado(inst)}
                      style={{ padding: '0.4rem 0.875rem', background: 'none', border: `1px solid ${inst.estado === 'activa' ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)'}`, color: inst.estado === 'activa' ? 'var(--red)' : 'var(--green)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.75rem', cursor: 'pointer' }}>
                      {inst.estado === 'activa' ? 'Desactivar' : 'Activar'}
                    </button>
                    <button onClick={() => { setEditandoId(inst.id); setEditData({ nombre: inst.nombre, cliente: inst.cliente, ubicacion: inst.ubicacion ?? '', estado: inst.estado }) }}
                      style={{ padding: '0.4rem 0.875rem', background: 'none', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-500)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Edit2 size={13} /> Editar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
