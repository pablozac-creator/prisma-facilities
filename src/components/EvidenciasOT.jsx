import { useEffect, useRef, useState } from 'react'
import { Camera, Upload, X, ImageOff, ZoomIn } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const ETIQUETAS_DEFAULT = ['Sin etiqueta', 'Antes', 'Despues', 'Proceso', 'Detalle']

const MSU_ROLES    = ['cliente_responsable', 'cliente_gerente']
const TREXON_ROLES = ['admin', 'jefe_tecnico', 'tecnico']

function getEtiquetasPorRol(rol) {
  if (MSU_ROLES.includes(rol))    return ['Antes', 'Detalle']
  if (TREXON_ROLES.includes(rol)) return ['Despues', 'Proceso', 'Detalle']
  return ETIQUETAS_DEFAULT
}

export default function EvidenciasOT({ otId, readOnly = false }) {
  const { profile } = useAuth()
  const etiquetasDisponibles = getEtiquetasPorRol(profile?.rol)
  const fileRef = useRef(null)
  const [evidencias, setEvidencias] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [etiqueta, setEtiqueta] = useState(() => getEtiquetasPorRol(profile?.rol)[0] ?? 'Antes')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { if (otId) fetchEvidencias() }, [otId])

  async function fetchEvidencias() {
    setLoading(true)
    const { data } = await supabase
      .from('evidencias')
      .select('id, url, descripcion, created_at, profiles(nombre)')
      .eq('ot_id', otId)
      .order('created_at', { ascending: true })
    setEvidencias(data ?? [])
    setLoading(false)
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { setError('El archivo no puede superar 10MB'); return }

    setUploading(true)
    setError('')

    const ext  = file.name.split('.').pop()
    const path = `ot-${otId}/${Date.now()}-${etiqueta.toLowerCase()}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from('evidencias')
      .upload(path, file, { upsert: false })

    if (uploadErr) {
      setError(uploadErr.message.includes('Bucket not found')
        ? 'Bucket "evidencias" no existe — crealo en Supabase → Storage'
        : uploadErr.message)
      setUploading(false)
      e.target.value = ''
      return
    }

    const { data: { publicUrl } } = supabase.storage.from('evidencias').getPublicUrl(path)

    await supabase.from('evidencias').insert({
      ot_id: otId,
      url: publicUrl,
      descripcion: etiqueta,
      subido_por: profile?.id,
    })

    e.target.value = ''
    setUploading(false)
    await fetchEvidencias()
  }

  async function handleEliminar(ev) {
    await supabase.from('evidencias').delete().eq('id', ev.id)
    // Extraer path del storage desde la URL
    const urlParts = ev.url.split('/evidencias/')
    if (urlParts[1]) {
      await supabase.storage.from('evidencias').remove([urlParts[1]])
    }
    setEvidencias(prev => prev.filter(e => e.id !== ev.id))
  }

  function etiquetaColor(desc) {
    if (desc === 'Antes')    return { bg: 'rgba(59,130,246,0.15)', border: 'rgba(59,130,246,0.3)', text: '#60A5FA' }
    if (desc === 'Despues')  return { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)', text: '#34D399' }
    if (desc === 'Proceso')  return { bg: 'rgba(232,114,26,0.15)', border: 'rgba(232,114,26,0.3)', text: '#F97316' }
    if (desc === 'Detalle')  return { bg: 'rgba(139,92,246,0.15)', border: 'rgba(139,92,246,0.3)', text: '#A78BFA' }
    return { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', text: 'var(--gray-400)' }
  }

  return (
    <div>
      {/* Título + botón upload */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
        <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.85rem', fontWeight: 700, color: 'var(--gray-300)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Camera size={15} /> Registro Fotográfico
          {evidencias.length > 0 && <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 400, color: 'var(--gray-600)' }}>({evidencias.length} fotos)</span>}
        </h3>
        {!readOnly && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              value={etiqueta}
              onChange={e => setEtiqueta(e.target.value)}
              style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--gray-300)', fontFamily: 'Inter', fontSize: '0.75rem', borderRadius: 7, padding: '0.35rem 0.6rem', cursor: 'pointer', outline: 'none' }}
            >
              {etiquetasDisponibles.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.4rem 0.875rem', borderRadius: 8,
                background: uploading ? 'rgba(232,114,26,0.3)' : 'rgba(232,114,26,0.12)',
                border: '1px solid rgba(232,114,26,0.3)',
                color: 'var(--orange-400)', fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 600,
                cursor: uploading ? 'default' : 'pointer',
              }}
            >
              {uploading ? (
                <span style={{ display: 'inline-block', width: 13, height: 13, border: '2px solid rgba(232,114,26,0.3)', borderTopColor: 'var(--orange-400)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              ) : (
                <Upload size={13} />
              )}
              {uploading ? 'Subiendo...' : 'Subir foto'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
          </div>
        )}
      </div>

      {error && (
        <div style={{ padding: '0.5rem 0.875rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--red)', marginBottom: '0.875rem' }}>
          {error}
        </div>
      )}

      {/* Grid de fotos */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
          {[1,2,3].map(i => <div key={i} style={{ aspectRatio: '4/3', background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />)}
        </div>
      ) : evidencias.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: 10, gap: 8 }}>
          <ImageOff size={24} color="var(--gray-700)" />
          <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-700)', margin: 0 }}>
            {readOnly ? 'Sin fotos registradas' : 'Subí fotos antes y después del trabajo'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
          {evidencias.map(ev => {
            const col = etiquetaColor(ev.descripcion)
            return (
              <div key={ev.id} style={{ position: 'relative', borderRadius: 9, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.07)', background: 'var(--navy-700)', aspectRatio: '4/3' }}>
                <img
                  src={ev.url}
                  alt={ev.descripcion ?? 'evidencia'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }}
                />
                {/* Fallback si imagen no carga */}
                <div style={{ display: 'none', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', background: 'var(--navy-700)' }}>
                  <ImageOff size={20} color="var(--gray-700)" />
                </div>

                {/* Etiqueta */}
                {ev.descripcion && ev.descripcion !== 'Sin etiqueta' && (
                  <div style={{ position: 'absolute', top: 5, left: 5, background: col.bg, border: `1px solid ${col.border}`, borderRadius: 5, padding: '1px 6px', fontFamily: 'Inter', fontSize: '0.62rem', fontWeight: 700, color: col.text }}>
                    {ev.descripcion}
                  </div>
                )}

                {/* Hover overlay */}
                <div
                  className="ev-overlay"
                  style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'background 0.15s', opacity: 0 }}
                  onMouseEnter={el => { el.currentTarget.style.background = 'rgba(0,0,0,0.55)'; el.currentTarget.style.opacity = '1' }}
                  onMouseLeave={el => { el.currentTarget.style.background = 'rgba(0,0,0,0)'; el.currentTarget.style.opacity = '0' }}
                >
                  <button
                    onClick={() => setPreview(ev.url)}
                    style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <ZoomIn size={14} color="#fff" />
                  </button>
                  {!readOnly && (
                    <button
                      onClick={() => handleEliminar(ev)}
                      style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(239,68,68,0.25)', border: '1px solid rgba(239,68,68,0.4)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <X size={13} color="#EF4444" />
                    </button>
                  )}
                </div>

                {/* Autor + fecha */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.7))', padding: '12px 6px 4px', fontFamily: 'Inter', fontSize: '0.55rem', color: 'rgba(255,255,255,0.5)' }}>
                  {ev.profiles?.nombre} · {new Date(ev.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Lightbox */}
      {preview && (
        <div
          onClick={() => setPreview(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', cursor: 'zoom-out' }}
        >
          <button onClick={() => setPreview(null)} style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '50%', width: 36, height: 36, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color="#fff" />
          </button>
          <img src={preview} alt="preview" onClick={e => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 10, objectFit: 'contain', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }} />
        </div>
      )}
    </div>
  )
}
