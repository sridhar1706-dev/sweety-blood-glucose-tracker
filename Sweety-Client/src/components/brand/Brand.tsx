import { HeartPulse } from 'lucide-react'
import { cn } from '../../lib/cn'

interface BrandProps {
  className?: string
  compact?: boolean
}

export function Brand({ className, compact = false }: BrandProps) {
  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <span className="grid size-11 place-items-center rounded-2xl bg-forest-800 text-white shadow-button">
        <HeartPulse aria-hidden="true" className="size-5" strokeWidth={2.2} />
      </span>
      <span>
        <span className="block text-lg font-bold tracking-tight text-slate-950">
          Sweety
        </span>
        {!compact && (
          <span className="block text-xs font-medium text-slate-500">
            Blood glucose tracker
          </span>
        )}
      </span>
    </div>
  )
}
