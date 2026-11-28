import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import { authApi } from '../api/auth'
import { session } from '../lib/session'
import type { LoginInput } from '../types/api'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const hasSession = Boolean(session.getToken())
  const userQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: hasSession,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ token, expiresAt, user }) => {
      session.save(token, expiresAt)
      queryClient.setQueryData(['auth', 'me'], user)
    },
  })

  const clearAuth = useCallback(() => {
    session.clear()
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
    try {
      if (session.getToken()) await authApi.logout()
    } finally {
      clearAuth()
      queryClient.clear()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: userQuery.data ?? null,
        isLoading: hasSession && userQuery.isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
