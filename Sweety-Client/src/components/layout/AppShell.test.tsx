import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'

const logout = vi.fn()

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { name: 'Test User', email: 'test@example.com' },
    logout,
  }),
}))

const renderShell = () => {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<AppShell />}><Route index element={<p>Dashboard page</p>} /></Route>
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AppShell logout', () => {
  beforeEach(() => logout.mockReset())

  it('navigates to login after a successful logout', async () => {
    const user = userEvent.setup()
    logout.mockResolvedValue(undefined)
    renderShell()
    await user.click(screen.getByRole('button', { name: 'Logout' }))
    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })
})
