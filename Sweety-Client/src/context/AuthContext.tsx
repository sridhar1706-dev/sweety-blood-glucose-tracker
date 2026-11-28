import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { authApi } from '../api/auth'
import { session } from '../lib/session'
import type { LoginInput } from '../types/api'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(session.getToken()))
  const userQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: isAuthenticated,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ token, expiresAt, user }) => {
      session.save(token, expiresAt)
      queryClient.setQueryData(['auth', 'me'], user)
      setIsAuthenticated(true)
    },
  })

  const clearAuth = useCallback(() => {
    session.clear()
    setIsAuthenticated(false)
    queryClient.removeQueries({ queryKey: ['auth'] })
  }, [queryClient])

  useEffect(() => {
    window.addEventListener('sweety:unauthorized', clearAuth)
    return () => window.removeEventListener('sweety:unauthorized', clearAuth)
  }, [clearAuth])

  const login = async (input: LoginInput) => {
    const result = await loginMutation.mutateAsync(input)
    return result.user
  }

  const logout = async () => {
    const token = session.getToken()
    clearAuth()
    queryClient.clear()

    try {
      if (token) await authApi.logout(token)
    } catch {
      // The local session is already cleared; remote revocation can fail safely.
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: isAuthenticated ? userQuery.data ?? null : null,
        isLoading: isAuthenticated && userQuery.isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
