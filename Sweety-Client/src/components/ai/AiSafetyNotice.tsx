import { ShieldCheck } from 'lucide-react'

export function AiSafetyNotice() {
  return <div className="flex gap-3 rounded-2xl border border-amber-200/80 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
    <p><strong>Educational support only.</strong> Sweety AI does not diagnose conditions, provide emergency care, or replace advice from a qualified healthcare professional.</p>
  </div>
}
