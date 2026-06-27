import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const InstalacionContext = createContext(null)

const STORAGE_KEY = 'prisma_facilities_instalacion_activa'

function toPercent(v) {
  if (v == null) return null
  const s = String(v)
  return s.endsWith('%') ? s : `${s}%`
}

function loadFromStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const inst = JSON.parse(saved)
    if (!inst?.id || !inst?.nombre) { localStorage.removeItem(STORAGE_KEY); return null }
    if (inst.sectores) {
      inst.sectores = inst.sectores.map(s => ({
        ...s,
        pin_top: toPercent(s.pin_top),
        pin_left: toPercent(s.pin_left),
      }))
    }
    return inst
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return null
  }
}

function saveToStorage(inst) {
  try {
    if (inst) localStorage.setItem(STORAGE_KEY, JSON.stringify(inst))
    else localStorage.removeItem(STORAGE_KEY)
  } catch { /* ignore */ }
}

export function InstalacionProvider({ children }) {
  const [instalacion, setInstalacion] = useState(() => loadFromStorage())
  const [loadingInstalacion, setLoadingInstalacion] = useState(false)
  const { profile } = useAuth()

  useEffect(() => {
    if (profile?.instalacion_id) {
      setInstalacionActiva(profile.instalacion_id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.instalacion_id])

  async function setInstalacionActiva(instalacionId) {
    if (!instalacionId) {
      setInstalacion(null)
      saveToStorage(null)
      return
    }
    setLoadingInstalacion(true)
    try {
      const { data: instData, error } = await supabase
        .from('instalaciones')
        .select('id, nombre, cliente, ubicacion, estado, created_at')
        .eq('id', instalacionId)
        .single()

      if (error || !instData) { setLoadingInstalacion(false); return }

      const { data: sectores } = await supabase
        .from('sectores')
        .select('id, nombre, color, pin_top, pin_left')
        .eq('instalacion_id', instalacionId)

      const sectoresNorm = (sectores ?? []).map(s => ({
        ...s,
        pin_top: toPercent(s.pin_top),
        pin_left: toPercent(s.pin_left),
      }))

      const completa = { ...instData, sectores: sectoresNorm }
      setInstalacion(completa)
      saveToStorage(completa)
    } finally {
      setLoadingInstalacion(false)
    }
  }

  function clearInstalacion() {
    setInstalacion(null)
    saveToStorage(null)
  }

  return (
    <InstalacionContext.Provider value={{ instalacion, loadingInstalacion, setInstalacionActiva, clearInstalacion }}>
      {children}
    </InstalacionContext.Provider>
  )
}

export function useInstalacion() {
  const ctx = useContext(InstalacionContext)
  if (!ctx) throw new Error('useInstalacion must be used inside InstalacionProvider')
  return ctx
}
