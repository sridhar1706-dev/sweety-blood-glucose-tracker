import type { LucideIcon } from 'lucide-react'
import { Card } from '../ui/Card'

export function SummaryCard({ label, value, unit, icon: Icon, tone = 'green' }: { label: string; value: number | null; unit?: string; icon: LucideIcon; tone?: 'green' | 'blue' | 'amber' | 'rose' }) {
  const tones = { green: 'bg-forest-50 text-forest-700', blue: 'bg-sky-50 text-sky-700', amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700' }
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value ?? '—'} {value !== null && unit && <span className="text-xs font-semibold text-slate-400">{unit}</span>}</p></div><span className={`grid size-10 place-items-center rounded-xl ${tones[tone]}`}><Icon className="size-5" /></span></div></Card>
}
