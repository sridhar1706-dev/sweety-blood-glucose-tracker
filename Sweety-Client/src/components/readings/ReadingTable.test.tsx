import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Reading } from '../../types/api'
import { ReadingTable } from './ReadingTable'

const reading: Reading = { id: 1, reading_date: '2026-01-15', time_slot: 'Morning (fasting)', glucose_value: 98, created_at: '2026-01-15T08:00:00Z', updated_at: '2026-01-15T08:00:00Z' }

describe('ReadingTable', () => {
  it('renders API data and exposes edit and delete actions', () => {
    const onEdit = vi.fn(); const onDelete = vi.fn()
    render(<ReadingTable readings={[reading]} onEdit={onEdit} onDelete={onDelete} />)
    expect(screen.getByText('98')).toBeInTheDocument()
    expect(screen.getByText('Within reference range')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /edit morning/i }))
    fireEvent.click(screen.getByRole('button', { name: /delete morning/i }))
    expect(onEdit).toHaveBeenCalledWith(reading)
    expect(onDelete).toHaveBeenCalledWith(reading)
  })
})
