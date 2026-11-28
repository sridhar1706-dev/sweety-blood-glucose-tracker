import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Salad } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { AiQuestionPage } from './AiQuestionPage'

const result = {
  response: {
    content: 'General balanced nutrition education.',
    feature: 'nutrition-guide',
    provider: 'mock',
    isMock: true,
    safety: { status: 'safe' as const, category: 'output-check-passed' },
    metadata: { requestId: 'request-1', model: 'mock-v1', contextRecordCount: 0 },
  },
  context: { personalDataUsed: false, readingCount: 0 },
}

const renderPage = (submit = vi.fn().mockResolvedValue(result)) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><AiQuestionPage title="Nutrition guide" description="General education" icon={Salad} prompt="What would you like to learn?" suggestions={['What makes a balanced meal?']} submit={submit} /></QueryClientProvider>)
  return submit
}

describe('AiQuestionPage', () => {
  it('keeps submission disabled for an empty question', () => {
    renderPage()
    expect(screen.getByRole('button', { name: /ask sweety/i })).toBeDisabled()
  })

  it('submits a suggestion and renders the bounded response', async () => {
    const user = userEvent.setup()
    const submit = renderPage()
    await user.click(screen.getByRole('button', { name: 'What makes a balanced meal?' }))
    await user.click(screen.getByRole('button', { name: /ask sweety/i }))
    expect(submit.mock.calls[0][0]).toBe('What makes a balanced meal?')
    expect(await screen.findByText('General balanced nutrition education.')).toBeInTheDocument()
    expect(screen.getByText(/Educational support only/)).toBeInTheDocument()
  })
})
