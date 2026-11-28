import type { LucideIcon } from 'lucide-react'

export function AiFeatureHeader({ eyebrow = 'Sweety AI companion', title, description, icon: Icon }: { eyebrow?: string; title: string; description: string; icon: LucideIcon }) {
  return <div className="flex items-start gap-4">
    <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-forest-800 text-white shadow-button"><Icon className="size-6" aria-hidden="true" /></div>
    <div><p className="text-sm font-bold text-forest-700">{eyebrow}</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p></div>
  </div>
}
