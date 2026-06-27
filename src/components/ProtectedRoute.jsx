import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--navy-900)',
      }}>
        <div style={{
          width: 32, height: 32, border: '3px solid var(--navy-600)',
          borderTopColor: 'var(--orange-500)', borderRadius: '50%',
          animation: 'spin 0.7s linear infinite',
        }} />
      </div>
    )
  }

  if (!user || !profile) return <Navigate to="/" replace />

  if (allowedRoles && !allowedRoles.includes(profile.rol)) {
    return <Navigate to="/" replace />
  }

  return children
}
