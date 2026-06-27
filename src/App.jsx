import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { InstalacionProvider } from './context/InstalacionContext'
import { ThemeProvider } from './context/ThemeContext'
import ProtectedRoute from './components/ProtectedRoute'

import Login from './pages/Login'
import SelectorInstalacion from './pages/SelectorInstalacion'

import DashboardAdmin from './pages/admin/DashboardAdmin'
import GestionInstalaciones from './pages/admin/GestionInstalaciones'
import GestionUsuarios from './pages/admin/GestionUsuarios'

import DashboardJefe from './pages/jefe/DashboardJefe'
import OrdenesTrabajo from './pages/jefe/OrdenesTrabajo'
import NuevaOT from './pages/jefe/NuevaOT'
import DetalleOT from './pages/jefe/DetalleOT'
import Jornadas from './pages/jefe/Jornadas'
import InformeSemanal from './pages/jefe/InformeSemanal'
import Certificaciones from './pages/jefe/Certificaciones'
import PlanoInstalacion from './pages/jefe/PlanoInstalacion'
import Lookahead from './pages/jefe/Lookahead'

import DashboardTecnico from './pages/tecnico/DashboardTecnico'
import MisOrdenes from './pages/tecnico/MisOrdenes'
import CerrarOT from './pages/tecnico/CerrarOT'
import MisJornadas from './pages/tecnico/MisJornadas'

import DashboardCliente from './pages/cliente/DashboardCliente'
import SeguimientoOT from './pages/cliente/SeguimientoOT'
import SolicitarOT from './pages/cliente/SolicitarOT'
import SolicitarOTA from './pages/cliente/SolicitarOTA'
import ProgramacionSemanal from './pages/cliente/ProgramacionSemanal'
import AprobacionOTA from './pages/cliente/AprobacionOTA'
import CertificacionesCliente from './pages/cliente/CertificacionesCliente'

import './App.css'

const R = {
  admin: 'admin',
  jefe: 'jefe_tecnico',
  tecnico: 'tecnico',
  resp: 'cliente_responsable',
  ger: 'cliente_gerente',
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <AuthProvider>
        <InstalacionProvider>
          <Routes>
            <Route path="/" element={<Login />} />

            <Route path="/selector" element={
              <ProtectedRoute allowedRoles={[R.admin, R.jefe]}>
                <SelectorInstalacion />
              </ProtectedRoute>
            } />

            {/* Admin */}
            <Route path="/admin/instalaciones" element={<ProtectedRoute allowedRoles={[R.admin]}><GestionInstalaciones /></ProtectedRoute>} />
            <Route path="/admin/usuarios" element={<ProtectedRoute allowedRoles={[R.admin]}><GestionUsuarios /></ProtectedRoute>} />
            <Route path="/admin/*" element={<ProtectedRoute allowedRoles={[R.admin]}><DashboardAdmin /></ProtectedRoute>} />

            {/* Jefe Técnico */}
            <Route path="/jefe/ordenes/nueva" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><NuevaOT /></ProtectedRoute>} />
            <Route path="/jefe/ordenes/:id" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><DetalleOT /></ProtectedRoute>} />
            <Route path="/jefe/ordenes" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><OrdenesTrabajo /></ProtectedRoute>} />
            <Route path="/jefe/lookahead" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><Lookahead /></ProtectedRoute>} />
            <Route path="/jefe/jornadas" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><Jornadas /></ProtectedRoute>} />
            <Route path="/jefe/informe-semanal" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><InformeSemanal /></ProtectedRoute>} />
            <Route path="/jefe/certificaciones" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><Certificaciones /></ProtectedRoute>} />
            <Route path="/jefe/plano" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><PlanoInstalacion /></ProtectedRoute>} />
            <Route path="/jefe/*" element={<ProtectedRoute allowedRoles={[R.admin, R.jefe]}><DashboardJefe /></ProtectedRoute>} />

            {/* Técnico campo */}
            <Route path="/tecnico/mis-ordenes/:id/cerrar" element={<ProtectedRoute allowedRoles={[R.admin, R.tecnico]}><CerrarOT /></ProtectedRoute>} />
            <Route path="/tecnico/mis-ordenes" element={<ProtectedRoute allowedRoles={[R.admin, R.tecnico]}><MisOrdenes /></ProtectedRoute>} />
            <Route path="/tecnico/jornadas" element={<ProtectedRoute allowedRoles={[R.admin, R.tecnico]}><MisJornadas /></ProtectedRoute>} />
            <Route path="/tecnico/*" element={<ProtectedRoute allowedRoles={[R.admin, R.tecnico]}><DashboardTecnico /></ProtectedRoute>} />

            {/* Cliente MSU */}
            <Route path="/cliente/solicitar-ot" element={<ProtectedRoute allowedRoles={[R.admin, R.resp]}><SolicitarOT /></ProtectedRoute>} />
            <Route path="/cliente/solicitar-ota" element={<ProtectedRoute allowedRoles={[R.admin, R.resp, R.ger]}><SolicitarOTA /></ProtectedRoute>} />
            <Route path="/cliente/programacion" element={<ProtectedRoute allowedRoles={[R.admin, R.resp]}><ProgramacionSemanal /></ProtectedRoute>} />
            <Route path="/cliente/aprobacion-ota" element={<ProtectedRoute allowedRoles={[R.admin, R.resp]}><AprobacionOTA /></ProtectedRoute>} />
            <Route path="/cliente/certificaciones" element={<ProtectedRoute allowedRoles={[R.admin, R.resp, R.ger]}><CertificacionesCliente /></ProtectedRoute>} />
            <Route path="/cliente/seguimiento" element={<ProtectedRoute allowedRoles={[R.admin, R.resp, R.ger]}><SeguimientoOT /></ProtectedRoute>} />
            <Route path="/cliente/*" element={<ProtectedRoute allowedRoles={[R.admin, R.resp, R.ger]}><DashboardCliente /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </InstalacionProvider>
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
