import { Pencil, Trash2 } from 'lucide-react'
import { getReadingStatus } from '../../config/readings'
import { formatDate } from '../../lib/date'
import type { Reading } from '../../types/api'

export function ReadingTable({ readings, onEdit, onDelete }: { readings: Reading[]; onEdit: (reading: Reading) => void; onDelete: (reading: Reading) => void }) {
  return <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
    <div className="hidden grid-cols-[1fr_1.25fr_1fr_1.2fr_auto] gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-400 md:grid"><span>Date</span><span>Time slot</span><span>Value</span><span>Status</span><span>Actions</span></div>
    <div className="divide-y divide-slate-100">{readings.map((reading) => { const status = getReadingStatus(reading.glucose_value); return <article key={reading.id} className="grid gap-3 p-5 md:grid-cols-[1fr_1.25fr_1fr_1.2fr_auto] md:items-center md:gap-4 md:px-6">
      <div><span className="text-xs font-semibold text-slate-400 md:hidden">Date</span><p className="text-sm font-semibold text-slate-700">{formatDate(reading.reading_date)}</p></div>
      <div><span className="text-xs font-semibold text-slate-400 md:hidden">Time slot</span><p className="text-sm text-slate-600">{reading.time_slot}</p></div>
      <div><span className="text-xs font-semibold text-slate-400 md:hidden">Value</span><p className="text-lg font-bold text-slate-950">{reading.glucose_value} <span className="text-xs font-medium text-slate-400">mg/dL</span></p></div>
      <div><span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span></div>
      <div className="flex gap-1 md:justify-end"><button onClick={() => onEdit(reading)} className="grid size-10 place-items-center rounded-xl text-slate-500 hover:bg-forest-50 hover:text-forest-800" aria-label={`Edit ${reading.time_slot} reading`}><Pencil className="size-4" /></button><button onClick={() => onDelete(reading)} className="grid size-10 place-items-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-700" aria-label={`Delete ${reading.time_slot} reading`}><Trash2 className="size-4" /></button></div>
    </article> })}</div>
  </div>
}
