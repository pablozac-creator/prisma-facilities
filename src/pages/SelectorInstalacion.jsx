import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, MapPin, ArrowRight, LogOut } from 'lucide-react'
import { PrismaLogo } from '../components/PrismaLogo'
import { useAuth } from '../context/AuthContext'
import { useInstalacion } from '../context/InstalacionContext'
import { supabase } from '../lib/supabase'

export default function SelectorInstalacion() {
  const { profile, logout } = useAuth()
  const { setInstalacionActiva, loadingInstalacion } = useInstalacion()
  const navigate = useNavigate()
  const [instalaciones, setInstalaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [selecting, setSelecting] = useState(null)

  useEffect(() => { fetchInstalaciones() }, [])

  async function fetchInstalaciones() {
    setLoading(true)
    const { data } = await supabase
      .from('instalaciones')
      .select('id, nombre, cliente, ubicacion, estado')
      .eq('estado', 'activa')
      .order('nombre')
    setInstalaciones(data ?? [])
    setLoading(false)
  }

  async function handleSelect(inst) {
    setSelecting(inst.id)
    await setInstalacionActiva(inst.id)
    const destino = profile?.rol === 'admin' ? '/admin' : '/jefe'
    navigate(destino)
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--navy-900)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '2rem',
    }}>

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2.5rem' }}>
        <PrismaLogo size={44} />
        <div>
          <div style={{ fontFamily: 'Montserrat', fontWeight: 800, fontSize: '1.4rem', color: '#fff', letterSpacing: '-0.02em' }}>PRISMA</div>
          <div style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--orange-500)', fontWeight: 600, letterSpacing: '0.12em' }}>FACILITIES</div>
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.15rem', fontWeight: 700, color: '#fff', marginBottom: 6 }}>
            Seleccioná una instalacion
          </h1>
          <p style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: 'var(--gray-600)' }}>
            Hola {profile?.nombre?.split(' ')[0]} — elegí con qué planta trabajar hoy
          </p>
        </div>

        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} style={{ height: 88, background: 'var(--navy-800)', borderRadius: 12, marginBottom: 10, animation: 'pulse-sk 1.4s ease infinite' }} />
          ))
        ) : instalaciones.length === 0 ? (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '2.5rem', textAlign: 'center' }}>
            <Building2 size={40} color="var(--gray-700)" style={{ marginBottom: 12 }} />
            <p style={{ fontFamily: 'Inter', fontSize: '0.85rem', color: 'var(--gray-600)' }}>No hay instalaciones activas asignadas</p>
          </div>
        ) : instalaciones.map(inst => (
          <button
            key={inst.id}
            onClick={() => handleSelect(inst)}
            disabled={!!selecting}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: '1rem',
              background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12, padding: '1.25rem 1.5rem', marginBottom: 10,
              cursor: 'pointer', textAlign: 'left', transition: 'border-color 0.2s, background 0.2s',
            }}
            onMouseEnter={ev => { ev.currentTarget.style.borderColor = 'rgba(232,114,26,0.4)'; ev.currentTarget.style.background = 'rgba(232,114,26,0.04)' }}
            onMouseLeave={ev => { ev.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; ev.currentTarget.style.background = 'var(--navy-800)' }}
          >
            <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(232,114,26,0.12)', border: '1px solid rgba(232,114,26,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Building2 size={20} color="var(--orange-500)" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'Montserrat', fontSize: '0.95rem', fontWeight: 700, color: '#fff', marginBottom: 3 }}>{inst.nombre}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)' }}>{inst.cliente}</span>
                {inst.ubicacion && (
                  <>
                    <span style={{ color: 'var(--gray-700)' }}>·</span>
                    <span style={{ fontFamily: 'Inter', fontSize: '0.73rem', color: 'var(--gray-700)', display: 'flex', alignItems: 'center', gap: 3 }}>
                      <MapPin size={11} /> {inst.ubicacion}
                    </span>
                  </>
                )}
              </div>
            </div>
            {selecting === inst.id ? (
              <span style={{ display: 'inline-block', width: 18, height: 18, border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'var(--orange-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            ) : (
              <ArrowRight size={18} color="var(--gray-700)" />
            )}
          </button>
        ))}

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', color: 'var(--gray-700)', fontFamily: 'Inter', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onMouseEnter={ev => ev.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={ev => ev.currentTarget.style.color = 'var(--gray-700)'}
          >
            <LogOut size={14} /> Cerrar sesion
          </button>
        </div>
      </div>
    </div>
  )
}
