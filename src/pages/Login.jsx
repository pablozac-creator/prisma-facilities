import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PrismaLogo } from '../components/PrismaLogo'
import { LogIn } from 'lucide-react'

const REDIRECT = {
  admin: '/admin',
  jefe_tecnico: '/selector',
  tecnico: '/tecnico',
  cliente_responsable: '/cliente',
  cliente_gerente: '/cliente',
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { profile } = await login(email, password)
      navigate(REDIRECT[profile?.rol] ?? '/', { replace: true })
    } catch (err) {
      console.error('Login error:', err)
      setError(err?.message ?? 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--navy-900)', padding: '1rem',
    }}>
      <div style={{
        width: '100%', maxWidth: 380,
        background: 'var(--navy-800)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 'var(--radius-lg)',
        padding: '2.5rem 2rem',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
          <PrismaLogo size={40} />
          <div>
            <div style={{ fontFamily: 'Montserrat', fontWeight: 800, fontSize: '1.25rem', color: '#fff', letterSpacing: '-0.02em' }}>PRISMA</div>
            <div style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--orange-500)', fontWeight: 600, letterSpacing: '0.12em' }}>FACILITIES</div>
          </div>
        </div>

        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.1rem', fontWeight: 700, color: 'var(--gray-200)', marginBottom: 4 }}>
            Iniciar sesión
          </h1>
          <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-600)' }}>
            Acceso restringido — solo personal autorizado
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label className="prisma-label">Email</label>
            <input
              type="email"
              className="prisma-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="usuario@ejemplo.com"
              required
              autoFocus
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="prisma-label">Contraseña</label>
            <input
              type="password"
              className="prisma-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div style={{
              padding: '0.6rem 0.875rem', marginBottom: '1rem',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--red)',
            }}>
              {error}
            </div>
          )}

          <button type="submit" className="prisma-btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? (
              <span style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            ) : (
              <><LogIn size={15} /> Ingresar</>
            )}
          </button>
        </form>

        <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
          <span style={{ fontFamily: 'Inter', fontSize: '0.7rem', color: 'var(--gray-600)' }}>
            Powered by <span style={{ color: 'var(--orange-500)', fontWeight: 600 }}>Trexon SRL</span>
          </span>
        </div>
      </div>
    </div>
  )
}
