import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, UserCog, Plus, Trash2, Edit2, Check, X } from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/admin',               label: 'Dashboard',     icon: Building2 },
  { path: '/admin/instalaciones', label: 'Instalaciones', icon: Building2 },
  { path: '/admin/usuarios',      label: 'Usuarios',      icon: UserCog },
]

const ROL_BADGE = {
  admin:               { v: 'danger',  l: 'Admin' },
  jefe_tecnico:        { v: 'orange',  l: 'Jefe Técnico' },
  tecnico:             { v: 'info',    l: 'Técnico' },
  cliente_responsable: { v: 'success', l: 'Resp. MSU' },
  cliente_gerente:     { v: 'neutral', l: 'Gerente MSU' },
}

const ROLES = ['admin', 'jefe_tecnico', 'tecnico', 'cliente_responsable', 'cliente_gerente']

const inputStyle = { width: '100%', boxSizing: 'border-box', background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-200)', fontFamily: 'Inter', fontSize: '0.82rem', borderRadius: 8, padding: '0.5rem 0.75rem', outline: 'none' }
const labelStyle = { fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gray-500)', display: 'block', marginBottom: 4 }

export default function GestionUsuarios() {
  const navigate = useNavigate()
  const [usuarios, setUsuarios] = useState([])
  const [instalaciones, setInstalaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [editandoId, setEditandoId] = useState(null)
  const [editData, setEditData] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    const [{ data: perfiles }, { data: insts }] = await Promise.all([
      supabase.from('profiles').select('id, nombre, rol, instalacion_id, instalaciones(nombre)').order('rol'),
      supabase.from('instalaciones').select('id, nombre').eq('estado', 'activa'),
    ])
    setUsuarios(perfiles ?? [])
    setInstalaciones(insts ?? [])
    setLoading(false)
  }

  function startEdit(u) {
    setEditandoId(u.id)
    setEditData({ nombre: u.nombre, rol: u.rol, instalacion_id: u.instalacion_id ?? '' })
  }

  async function saveEdit(id) {
    setSaving(true)
    await supabase.from('profiles').update({
      nombre: editData.nombre,
      rol: editData.rol,
      instalacion_id: editData.instalacion_id || null,
    }).eq('id', id)
    setEditandoId(null)
    await fetchAll()
    setSaving(false)
  }

  const byRol = {}
  usuarios.forEach(u => {
    if (!byRol[u.rol]) byRol[u.rol] = []
    byRol[u.rol].push(u)
  })

  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.3rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>Gestión de Usuarios</h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>{usuarios.length} usuarios registrados</p>
          </div>
        </div>

        <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: 10, padding: '0.875rem 1.25rem', marginBottom: '1.5rem' }}>
          <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)', margin: 0 }}>
            <strong style={{ color: '#60A5FA' }}>Nota:</strong> Los usuarios se crean desde el panel de Supabase → Authentication. Aquí podés editar su nombre, rol e instalación asignada.
          </p>
        </div>

        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ height: 64, background: 'var(--navy-800)', borderRadius: 10, marginBottom: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)' }}>
                  {['Nombre', 'Rol', 'Instalación', 'Acciones'].map(h => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontFamily: 'Inter', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gray-600)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usuarios.map(u => {
                  const rb = ROL_BADGE[u.rol] ?? ROL_BADGE.tecnico
                  const isEdit = editandoId === u.id
                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {isEdit ? (
                          <input value={editData.nombre} onChange={e => setEditData(p => ({ ...p, nombre: e.target.value }))} style={{ ...inputStyle, width: 160 }} />
                        ) : (
                          <span style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-200)' }}>{u.nombre}</span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {isEdit ? (
                          <select value={editData.rol} onChange={e => setEditData(p => ({ ...p, rol: e.target.value }))}
                            style={{ ...inputStyle, width: 160, cursor: 'pointer' }}>
                            {ROLES.map(r => <option key={r} value={r}>{ROL_BADGE[r]?.l ?? r}</option>)}
                          </select>
                        ) : (
                          <Badge variant={rb.v}>{rb.l}</Badge>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {isEdit ? (
                          <select value={editData.instalacion_id} onChange={e => setEditData(p => ({ ...p, instalacion_id: e.target.value }))}
                            style={{ ...inputStyle, width: 180, cursor: 'pointer' }}>
                            <option value="">— Sin instalación —</option>
                            {instalaciones.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                          </select>
                        ) : (
                          <span style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-500)' }}>{u.instalaciones?.nombre ?? '—'}</span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {isEdit ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => saveEdit(u.id)} disabled={saving}
                              style={{ padding: '4px 12px', background: 'var(--orange-500)', border: 'none', color: '#fff', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Check size={12} /> Guardar
                            </button>
                            <button onClick={() => setEditandoId(null)}
                              style={{ padding: '4px 8px', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--gray-500)', borderRadius: 6, cursor: 'pointer' }}>
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => startEdit(u)}
                            style={{ padding: '4px 10px', background: 'none', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-500)', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                            onMouseEnter={ev => ev.currentTarget.style.borderColor = 'rgba(232,114,26,0.3)'}
                            onMouseLeave={ev => ev.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
                          >
                            <Edit2 size={12} /> Editar
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  )
}
