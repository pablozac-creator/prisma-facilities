import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { LogOut, Menu, X, Sun, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useInstalacion } from '../context/InstalacionContext'
import { useTheme } from '../context/ThemeContext'
import { PrismaLogo } from './PrismaLogo'

const SIDEBAR_W = 240
const MOBILE_BP = 768

function getInitials(name) {
  if (!name) return '??'
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

export default function Layout({ children, menuItems = [], fullPage = false }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= MOBILE_BP)
  const { theme, toggle: toggleTheme } = useTheme()

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= MOBILE_BP)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  const { profile, logout } = useAuth()
  const { instalacion } = useInstalacion()
  const navigate = useNavigate()
  const location = useLocation()

  function isActive(item) {
    if (location.pathname === item.path) return true
    if (item.path.split('/').length > 2) return location.pathname.startsWith(item.path)
    return false
  }

  function handleNav(path) { navigate(path); setMobileOpen(false) }

  async function handleLogout() { await logout(); navigate('/', { replace: true }) }

  const initials = getInitials(profile?.nombre)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--navy-800)' }}>

      {/* ── Desktop Sidebar ── */}
      <aside style={{
        width: SIDEBAR_W, minHeight: '100vh',
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
        display: isMobile ? 'none' : 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 40,
      }} className="prisma-sidebar">

        {/* Logo */}
        <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '1.25rem 1rem' }}>
            <PrismaLogo size={32} />
            <div>
              <div style={{ fontFamily: 'Montserrat', fontWeight: 700, fontSize: '1rem', color: '#fff' }}>PRISMA</div>
              <div style={{ fontFamily: 'Inter', fontSize: '0.65rem', color: 'var(--orange-500)', fontWeight: 600, letterSpacing: '0.08em' }}>FACILITIES</div>
            </div>
          </div>
          {instalacion && (
            <div style={{ padding: '0 1rem 0.875rem' }}>
              <div style={{
                padding: '5px 8px',
                background: 'rgba(232,114,26,0.08)',
                border: '1px solid rgba(232,114,26,0.18)',
                borderRadius: 'var(--radius-sm)',
                fontFamily: 'var(--font-body)',
                fontSize: '0.7rem', color: 'var(--orange-500)', fontWeight: 500,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {instalacion.nombre}
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '0.75rem 0.5rem', overflowY: 'auto' }}>
          {menuItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item)
            return (
              <button key={item.path} onClick={() => handleNav(item.path)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '0.625rem 0.875rem', marginBottom: 1,
                borderRadius: 'var(--radius-sm)', border: 'none',
                borderLeft: active ? '3px solid var(--orange-500)' : '3px solid transparent',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontWeight: 500, fontSize: '0.82rem',
                color: active ? '#fff' : 'var(--gray-400)',
                background: active ? 'var(--navy-700)' : 'transparent',
                transition: 'background 0.12s, color 0.12s', textAlign: 'left',
                paddingLeft: active ? 'calc(0.875rem - 3px)' : '0.875rem',
              }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'var(--navy-800)'; e.currentTarget.style.color = 'var(--gray-200)' } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--gray-400)' } }}
              >
                {Icon && <Icon size={16} strokeWidth={active ? 2.2 : 1.8} style={{ flexShrink: 0 }} />}
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* User footer */}
        <div style={{ padding: '0.875rem 1rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'rgba(232,114,26,0.15)', border: '1px solid rgba(232,114,26,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Montserrat', fontWeight: 700, fontSize: '0.65rem',
              color: 'var(--orange-500)', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', fontWeight: 500, color: 'var(--gray-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {profile?.nombre ?? 'Usuario'}
              </div>
              <div style={{ fontFamily: 'Inter', fontSize: '0.65rem', color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {profile?.rol?.replace('_', ' ')}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '0.4rem', border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 'var(--radius-sm)', background: 'transparent',
                color: 'var(--gray-400)', fontFamily: 'Inter', fontSize: '0.7rem',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--orange-500)'; e.currentTarget.style.borderColor = 'rgba(232,114,26,0.25)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--gray-400)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}
            >
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              {theme === 'dark' ? 'Claro' : 'Oscuro'}
            </button>
          </div>
          <button onClick={handleLogout} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 7,
            padding: '0.45rem 0.75rem', border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 'var(--radius-sm)', background: 'transparent',
            color: 'var(--gray-600)', fontFamily: 'Inter', fontSize: '0.72rem',
            cursor: 'pointer', transition: 'color 0.15s, border-color 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--orange-500)'; e.currentTarget.style.borderColor = 'rgba(232,114,26,0.25)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--gray-600)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}
          >
            <LogOut size={13} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Mobile Header ── */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 56,
        background: 'var(--navy-900)', borderBottom: '1px solid rgba(255,255,255,0.05)',
        display: isMobile ? 'flex' : 'none', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 1rem', zIndex: 50,
      }} className="prisma-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <PrismaLogo size={28} />
          <span style={{ fontFamily: 'Montserrat', fontWeight: 700, fontSize: '1rem', color: '#fff' }}>PRISMA</span>
          {instalacion && (
            <span style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>
              / {instalacion.nombre}
            </span>
          )}
        </div>
        <button onClick={() => setMobileOpen(v => !v)} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer', padding: 4 }}>
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* ── Mobile Drawer ── */}
      {mobileOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'rgba(0,0,0,0.5)' }} onClick={() => setMobileOpen(false)}>
          <div style={{
            position: 'absolute', top: 56, left: 0, bottom: 0, width: 240,
            background: 'var(--navy-900)', borderRight: '1px solid rgba(255,255,255,0.05)',
            padding: '0.75rem 0.5rem', overflowY: 'auto',
          }} onClick={e => e.stopPropagation()}>
            {menuItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item)
              return (
                <button key={item.path} onClick={() => handleNav(item.path)} style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                  padding: '0.75rem 0.875rem', marginBottom: 1,
                  borderRadius: 'var(--radius-sm)', border: 'none',
                  borderLeft: active ? '3px solid var(--orange-500)' : '3px solid transparent',
                  cursor: 'pointer', fontFamily: 'Inter', fontWeight: 500, fontSize: '0.85rem',
                  color: active ? '#fff' : 'var(--gray-400)',
                  background: active ? 'var(--navy-700)' : 'transparent',
                }}>
                  {Icon && <Icon size={16} />}
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Main ── */}
      <main style={{
        flex: 1,
        marginLeft: isMobile ? 0 : SIDEBAR_W,
        paddingTop: isMobile ? 56 : 0,
        paddingBottom: isMobile ? 58 : 0,
        height: fullPage ? '100vh' : undefined,
        minHeight: fullPage ? undefined : '100vh',
        overflow: fullPage ? 'hidden' : undefined,
        display: fullPage ? 'flex' : undefined,
        flexDirection: fullPage ? 'column' : undefined,
      }} className={fullPage ? 'prisma-main full-page' : 'prisma-main'}>
        {children}
      </main>

      {/* ── Mobile Bottom Nav ── */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, height: 58,
        background: 'var(--navy-900)', borderTop: '1px solid rgba(255,255,255,0.06)',
        display: isMobile ? 'flex' : 'none', alignItems: 'center', justifyContent: 'space-around', zIndex: 40,
      }} className="prisma-bottom-nav">
        {menuItems.slice(0, 5).map((item) => {
          const Icon = item.icon
          const active = isActive(item)
          return (
            <button key={item.path} onClick={() => handleNav(item.path)} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
              background: 'none', border: 'none', cursor: 'pointer',
              color: active ? 'var(--orange-500)' : 'var(--gray-600)',
              padding: '4px 10px',
            }}>
              {Icon && <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />}
              <span style={{ fontFamily: 'Inter', fontSize: '0.6rem', letterSpacing: '0.03em' }}>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
