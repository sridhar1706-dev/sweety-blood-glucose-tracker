import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AiResponsePanel } from './AiResponsePanel'

const response = {
  content: 'A carefully bounded educational response.',
  feature: 'nutrition-guide',
  provider: 'mock',
  isMock: true,
  safety: { status: 'safe' as const, category: 'output-check-passed' },
  metadata: { requestId: 'request-1', model: 'mock-v1', contextRecordCount: 0 },
}

describe('AiResponsePanel', () => {
  it('clearly labels simulated output and its safety status', () => {
    render(<AiResponsePanel response={response} />)
    expect(screen.getByText('Simulated AI')).toBeInTheDocument()
    expect(screen.getByText(response.content)).toBeInTheDocument()
    expect(screen.getByText(/Safety: safe/)).toBeInTheDocument()
  })

  it('shows a safety-response badge for restricted content', () => {
    render(<AiResponsePanel response={{ ...response, safety: { status: 'restricted', category: 'unsafe-nutrition-request' } }} />)
    expect(screen.getByText('Safety response')).toBeInTheDocument()
  })
})
