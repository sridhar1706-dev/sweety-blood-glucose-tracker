import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import { session } from './session'

describe('session storage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.useRealTimers())

  it('persists a token until its expiry', () => {
    session.save('token-value', '2099-01-01T00:00:00.000Z')
    expect(session.getToken()).toBe('token-value')
  })

  it('clears expired credentials', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    session.save('expired-token', '2026-01-01T00:00:00.000Z')
    expect(session.getToken()).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})
