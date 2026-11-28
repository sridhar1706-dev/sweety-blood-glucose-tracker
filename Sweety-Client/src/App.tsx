import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLayout } from './components/auth/AuthLayout'
import { AppShell } from './components/layout/AppShell'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { PublicOnlyRoute } from './routes/PublicOnlyRoute'

const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const ReadingsPage = lazy(() => import('./pages/ReadingsPage').then((module) => ({ default: module.ReadingsPage })))
const AccountPage = lazy(() => import('./pages/AccountPage').then((module) => ({ default: module.AccountPage })))
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((module) => ({ default: module.ReportsPage })))
const AiChatPage = lazy(() => import('./pages/AiChatPage').then((module) => ({ default: module.AiChatPage })))
const AiAnalyzerPage = lazy(() => import('./pages/AiAnalyzerPage').then((module) => ({ default: module.AiAnalyzerPage })))
const NutritionPage = lazy(() => import('./pages/NutritionPage').then((module) => ({ default: module.NutritionPage })))
const LifestylePage = lazy(() => import('./pages/LifestylePage').then((module) => ({ default: module.LifestylePage })))

export default function App() {
  return <Suspense fallback={<LoadingScreen />}><Routes>
    <Route element={<PublicOnlyRoute />}><Route element={<AuthLayout />}><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /></Route></Route>
    <Route element={<ProtectedRoute />}><Route element={<AppShell />}>
      <Route index element={<DashboardPage />} />
      <Route path="readings" element={<ReadingsPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="ai/chat" element={<AiChatPage />} />
      <Route path="ai/analyzer" element={<AiAnalyzerPage />} />
      <Route path="ai/nutrition" element={<NutritionPage />} />
      <Route path="ai/lifestyle" element={<LifestylePage />} />
      <Route path="account" element={<AccountPage />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>
}
