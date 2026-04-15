import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/auth'
import { ToastProvider } from './context/toast'
import Layout from './components/layout'
import LoginPage    from './pages/login'
import Dashboard    from './pages/dashboard'
import MenusPage    from './pages/menus'
import DishesPage   from './pages/dishes'
import UsersPage    from './pages/users'
import QRScansPage  from './pages/qrscans'
import RatingsPage  from './pages/ratings'
import PollsPage    from './pages/polls'
import MyQRPage     from './pages/myqr'
import ScannerPage  from './pages/scanner'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (user) return <Navigate to="/" replace />
  return children
}

function FullScreenLoader() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{
          width: 44, height: 44,
          border: '3px solid rgba(255,255,255,0.15)',
          borderTop: '3px solid #4facfe',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <span style={{ color: '#4a6075', fontFamily: 'var(--font-display)', fontSize: 13 }}>Loading…</span>
      </div>
    </div>
  )
}

function AppShell() {
  return (
    <>
      <div className="aurora-bg" />
      <div style={{ position: 'relative', zIndex: 1, height: '100vh' }}>
        <Routes>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/*" element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/"         element={<Dashboard />} />
                  <Route path="/menus"    element={<MenusPage />} />
                  <Route path="/dishes"   element={<DishesPage />} />
                  <Route path="/ratings"  element={<RatingsPage />} />
                  <Route path="/polls"    element={<PollsPage />} />
                  <Route path="/my-qr"   element={<ProtectedRoute roles={['student']}><MyQRPage /></ProtectedRoute>} />
                  <Route path="/scanner" element={<ProtectedRoute roles={['admin','staff']}><ScannerPage /></ProtectedRoute>} />
                  <Route path="/qr-scans" element={<ProtectedRoute roles={['admin','staff']}><QRScansPage /></ProtectedRoute>} />
                  <Route path="/users"    element={<ProtectedRoute roles={['admin','staff']}><UsersPage /></ProtectedRoute>} />
                  <Route path="*"         element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          } />
        </Routes>
      </div>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}