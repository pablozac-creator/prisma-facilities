import { useEffect, useRef, useState } from 'react'
import { Paperclip, Upload, Trash2, FileText, Download } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const TIPOS_PERMITIDOS = [
  'application/pdf',
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/vnd.dwg', 'application/octet-stream',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

function iconoTipo(tipo) {
  if (!tipo) return '📄'
  if (tipo.includes('pdf')) return '📕'
  if (tipo.includes('image')) return '🖼️'
  if (tipo.includes('word') || tipo.includes('document')) return '📝'
  if (tipo.includes('excel') || tipo.includes('sheet')) return '📊'
  if (tipo.includes('dwg') || tipo.includes('octet')) return '📐'
  return '📄'
}

export default function AdjuntosOT({ otId, readOnly = false }) {
  const { profile } = useAuth()
  const fileRef = useRef()
  const [adjuntos, setAdjuntos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { if (otId) fetchAdjuntos() }, [otId])

  async function fetchAdjuntos() {
    setLoading(true)
    const { data } = await supabase
      .from('adjuntos')
      .select('*,profiles(nombre)')
      .eq('ot_id', otId)
      .order('created_at', { ascending: false })
    setAdjuntos(data ?? [])
    setLoading(false)
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')

    if (file.size > 20 * 1024 * 1024) {
      setError('El archivo no puede superar 20 MB')
      return
    }

    setUploading(true)
    const ext = file.name.split('.').pop()
    const path = `adjuntos/${otId}/${Date.now()}.${ext}`

    const { error: upErr } = await supabase.storage
      .from('adjuntos')
      .upload(path, file, { contentType: file.type })

    if (upErr) {
      setError(upErr.message)
      setUploading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage.from('adjuntos').getPublicUrl(path)

    await supabase.from('adjuntos').insert({
      ot_id: otId,
      url: publicUrl,
      nombre: file.name,
      tipo: file.type || 'application/octet-stream',
      subido_por: profile?.id,
    })

    await fetchAdjuntos()
    setUploading(false)
    e.target.value = ''
  }

  async function eliminar(adj) {
    if (!window.confirm(`¿Eliminar "${adj.nombre}"?`)) return
    const urlPath = new URL(adj.url).pathname.split('/storage/v1/object/public/adjuntos/')[1]
    if (urlPath) await supabase.storage.from('adjuntos').remove([urlPath])
    await supabase.from('adjuntos').delete().eq('id', adj.id)
    setAdjuntos(prev => prev.filter(a => a.id !== adj.id))
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Paperclip size={15} /> Adjuntos
          <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 400, color: 'var(--gray-600)' }}>
            (planos, documentos, procedimientos)
          </span>
        </h3>
        {!readOnly && (
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '0.35rem 0.75rem', borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
              color: 'var(--gray-400)', fontFamily: 'Inter', fontSize: '0.72rem',
              cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--orange-500)'; e.currentTarget.style.borderColor = 'rgba(232,114,26,0.3)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--gray-400)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)' }}
          >
            <Upload size={12} /> {uploading ? 'Subiendo...' : 'Adjuntar archivo'}
          </button>
        )}
        <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={handleFile}
          accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.dwg,.doc,.docx,.xls,.xlsx" />
      </div>

      {error && (
        <div style={{ padding: '0.5rem 0.875rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--red)', marginBottom: 10 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ height: 40, background: 'var(--navy-700)', borderRadius: 6, animation: 'pulse-sk 1.4s ease infinite' }} />
      ) : adjuntos.length === 0 ? (
        <div style={{
          padding: '1.5rem', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.08)',
          borderRadius: 8, fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-700)',
        }}>
          Sin adjuntos
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {adjuntos.map(adj => (
            <div key={adj.id} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '0.6rem 0.875rem',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: 8,
            }}>
              <span style={{ fontSize: '1rem', flexShrink: 0 }}>{iconoTipo(adj.tipo)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {adj.nombre}
                </div>
                <div style={{ fontFamily: 'Inter', fontSize: '0.68rem', color: 'var(--gray-700)' }}>
                  {adj.profiles?.nombre ?? '—'} · {new Date(adj.created_at).toLocaleDateString('es-AR')}
                </div>
              </div>
              <a href={adj.url} target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--gray-600)', padding: 4, display: 'flex', alignItems: 'center' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--orange-500)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-600)'}
              >
                <Download size={14} />
              </a>
              {!readOnly && (
                <button onClick={() => eliminar(adj)}
                  style={{ background: 'none', border: 'none', color: 'var(--gray-700)', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}
                  onMouseEnter={ev => ev.currentTarget.style.color = 'var(--red)'}
                  onMouseLeave={ev => ev.currentTarget.style.color = 'var(--gray-700)'}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
