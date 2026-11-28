import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { session } from '../lib/session'
import { AuthProvider } from './AuthContext'

const { me, logoutRequest } = vi.hoisted(() => ({
  me: vi.fn(),
  logoutRequest: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  authApi: {
    me,
    logout: logoutRequest,
    login: vi.fn(),
    register: vi.fn(),
  },
}))

const currentUser = {
  id: 1,
  name: 'Test User',
  email: 'test@example.com',
  created_at: '2026-11-28T00:00:00.000Z',
  updated_at: '2026-11-28T00:00:00.000Z',
}

function SessionState() {
  const { user, logout } = useAuth()
  return <div><p>{user ? user.name : 'Signed out'}</p><button onClick={() => { void logout() }}>Sign out</button></div>
}

describe('AuthProvider logout', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    me.mockResolvedValue(currentUser)
  })

  it('clears React and browser session state before remote revocation completes', async () => {
    const user = userEvent.setup()
    session.save('test-token', '2099-01-01T00:00:00.000Z')
    logoutRequest.mockReturnValue(new Promise(() => undefined))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(<QueryClientProvider client={client}><AuthProvider><SessionState /></AuthProvider></QueryClientProvider>)
    expect(await screen.findByText('Test User')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('Signed out')).toBeInTheDocument()
    expect(session.getToken()).toBeNull()
    expect(logoutRequest).toHaveBeenCalledWith('test-token')
  })
})
