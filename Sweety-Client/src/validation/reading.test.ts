import { describe, expect, it, vi, afterEach } from 'vitest'
import { readingSchema } from './reading'

describe('reading validation', () => {
  afterEach(() => vi.useRealTimers())

  it('accepts a whole glucose value in range', () => {
    expect(readingSchema.safeParse({ readingDate: '2026-01-15', timeSlot: 'Morning (fasting)', glucoseValue: 105 }).success).toBe(true)
  })

  it.each([39, 601, 100.5])('rejects invalid glucose value %s', (glucoseValue) => {
    expect(readingSchema.safeParse({ readingDate: '2026-01-15', timeSlot: 'After lunch', glucoseValue }).success).toBe(false)
  })

  it('rejects future dates', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-01-15T12:00:00'))
    expect(readingSchema.safeParse({ readingDate: '2026-01-16', timeSlot: 'After dinner', glucoseValue: 120 }).success).toBe(false)
  })
})
