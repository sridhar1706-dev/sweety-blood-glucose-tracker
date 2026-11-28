import { Activity, ArrowDown, ArrowUp, CalendarDays } from 'lucide-react'
import { SummaryCard } from '../dashboard/SummaryCard'
import type { GlucoseSummary } from '../../types/api'

export function ReportSummary({ summary }: { summary: GlucoseSummary }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Average" value={summary.average} unit="mg/dL" icon={Activity} /><SummaryCard label="Highest" value={summary.highest} unit="mg/dL" icon={ArrowUp} tone="rose" /><SummaryCard label="Lowest" value={summary.lowest} unit="mg/dL" icon={ArrowDown} tone="blue" /><SummaryCard label="Total readings" value={summary.total} icon={CalendarDays} tone="amber" /></div>
}
