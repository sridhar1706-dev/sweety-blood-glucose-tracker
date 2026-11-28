import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLayout } from './components/auth/AuthLayout'
import { AppShell } from './components/layout/AppShell'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { PublicOnlyRoute } from './routes/PublicOnlyRoute'

const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const PlaceholderPage = lazy(() => import('./pages/PlaceholderPage').then((module) => ({ default: module.PlaceholderPage })))

export default function App() {
  return <Suspense fallback={<LoadingScreen />}><Routes>
    <Route element={<PublicOnlyRoute />}><Route element={<AuthLayout />}><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /></Route></Route>
    <Route element={<ProtectedRoute />}><Route element={<AppShell />}>
      <Route index element={<PlaceholderPage title="Dashboard" description="Your daily glucose overview will appear here." />} />
      <Route path="readings" element={<PlaceholderPage title="Reading history" description="Your reading history will appear here." />} />
      <Route path="reports" element={<PlaceholderPage title="Reports" description="Your glucose reports will appear here." />} />
      <Route path="account" element={<PlaceholderPage title="Account" description="Your account details will appear here." />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>
}
