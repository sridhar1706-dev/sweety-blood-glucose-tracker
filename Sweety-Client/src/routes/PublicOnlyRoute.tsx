import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LoadingScreen } from '../components/ui/LoadingScreen'

export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  return user ? <Navigate to="/" replace /> : <Outlet />
}
