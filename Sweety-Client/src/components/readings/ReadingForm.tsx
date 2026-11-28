import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { TIME_SLOTS } from '../../config/readings'
import { todayIso } from '../../lib/date'
import type { Reading } from '../../types/api'
import { readingSchema, type ReadingFormValues } from '../../validation/reading'
import { Button } from '../ui/Button'

export function ReadingForm({ reading, isSubmitting, onSubmit, onCancel }: { reading?: Reading | null; isSubmitting: boolean; onSubmit: (values: ReadingFormValues) => Promise<unknown>; onCancel: () => void }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReadingFormValues>({
    resolver: zodResolver(readingSchema),
    defaultValues: { readingDate: reading?.reading_date ?? todayIso(), timeSlot: reading?.time_slot ?? 'Morning (fasting)', glucoseValue: reading?.glucose_value ?? 100 },
  })
  useEffect(() => { reset({ readingDate: reading?.reading_date ?? todayIso(), timeSlot: reading?.time_slot ?? 'Morning (fasting)', glucoseValue: reading?.glucose_value ?? 100 }) }, [reading, reset])
  const fieldClass = 'mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-100'

  return <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
    <label className="block text-sm font-semibold text-slate-700">Reading date<input type="date" max={todayIso()} className={fieldClass} {...register('readingDate')} />{errors.readingDate && <span className="mt-1 block text-xs text-rose-600">{errors.readingDate.message}</span>}</label>
    <label className="block text-sm font-semibold text-slate-700">Time slot<select className={fieldClass} {...register('timeSlot')}>{TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select>{errors.timeSlot && <span className="mt-1 block text-xs text-rose-600">{errors.timeSlot.message}</span>}</label>
    <label className="block text-sm font-semibold text-slate-700">Glucose value <span className="font-normal text-slate-400">(mg/dL)</span><input type="number" inputMode="numeric" min="40" max="600" step="1" className={fieldClass} {...register('glucoseValue')} />{errors.glucoseValue && <span className="mt-1 block text-xs text-rose-600">{errors.glucoseValue.message}</span>}</label>
    <div className="flex justify-end gap-3 pt-2"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : reading ? 'Save changes' : 'Add reading'}</Button></div>
  </form>
}
