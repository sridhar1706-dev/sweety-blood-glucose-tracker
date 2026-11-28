import type { TimeSlot } from '../types/api'

export const TIME_SLOTS: TimeSlot[] = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
]

export const SLOT_SHORT_LABELS: Record<TimeSlot, string> = {
  'Morning (fasting)': 'Fasting',
  'After breakfast': 'Breakfast',
  'After lunch': 'Lunch',
  'After dinner': 'Dinner',
}

export function getReadingStatus(value: number) {
  if (value < 70) return { label: 'Below reference range', className: 'bg-amber-50 text-amber-700 border-amber-200' }
  if (value > 180) return { label: 'Above reference range', className: 'bg-rose-50 text-rose-700 border-rose-200' }
  return { label: 'Within reference range', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
}
