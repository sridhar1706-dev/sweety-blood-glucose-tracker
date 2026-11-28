import { z } from 'zod'
import { TIME_SLOTS } from '../config/readings'
import { todayIso } from '../lib/date'

export const readingSchema = z.object({
  readingDate: z.string().min(1, 'Select a date').refine((date) => date <= todayIso(), 'Reading date cannot be in the future'),
  timeSlot: z.enum(TIME_SLOTS, { error: 'Select a time slot' }),
  glucoseValue: z.coerce.number<number>().int('Enter a whole number').min(40, 'Minimum is 40 mg/dL').max(600, 'Maximum is 600 mg/dL'),
})

export type ReadingFormValues = z.infer<typeof readingSchema>
