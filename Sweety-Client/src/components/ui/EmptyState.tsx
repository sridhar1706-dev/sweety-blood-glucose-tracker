import { Activity } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-forest-200 bg-forest-50/50 p-8 text-center">
    <span className="grid size-12 place-items-center rounded-2xl bg-white text-forest-700 shadow-sm"><Activity className="size-5" /></span>
    <h3 className="mt-4 font-bold text-slate-950">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>{action && <div className="mt-5">{action}</div>}
  </div>
}
