import { useMutation, useQuery } from '@tanstack/react-query'
import { BarChart3, LoaderCircle, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { reportsApi } from '../api/reports'
import { aiApi } from '../api/ai'
import { getApiErrorMessage } from '../api/client'
import { AiResponsePanel } from '../components/ai/AiResponsePanel'
import { GlucoseChart } from '../components/dashboard/GlucoseChart'
import { ReportSummary } from '../components/reports/ReportSummary'
import { RangeVisualization } from '../components/reports/RangeVisualization'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState, LoadingCards } from '../components/ui/QueryState'
import { cn } from '../lib/cn'
import { formatDate, todayIso } from '../lib/date'
import type { DailyReport, PeriodReport } from '../types/api'
import { toast } from 'sonner'

type ReportType = 'daily' | 'month-to-date' | 'monthly'
const reportTabs: { value: ReportType; label: string; description: string }[] = [
  { value: 'daily', label: 'Daily', description: 'One selected day' },
  { value: 'month-to-date', label: 'Month to date', description: 'Month start through selected date' },
  { value: 'monthly', label: 'Previous month', description: 'Complete previous calendar month' },
]

export function ReportsPage() {
  const [type, setType] = useState<ReportType>('daily')
  const [date, setDate] = useState(todayIso())
  const query = useQuery<DailyReport | PeriodReport>({
    queryKey: ['reports', type, date],
    queryFn: () => type === 'daily' ? reportsApi.daily(date) : type === 'month-to-date' ? reportsApi.monthToDate(date) : reportsApi.monthly(date),
  })
  const aiSummary = useMutation({
    mutationFn: () => aiApi.reportSummary(type, date),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const summary = query.data?.summary
  const daily = type === 'daily' && query.data && 'readings' in query.data ? query.data : null
  const period = type !== 'daily' && query.data && 'period' in query.data ? query.data.period : null

  return <div><div><p className="text-sm font-bold text-forest-700">Reports</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Understand your patterns</h1><p className="mt-2 text-sm text-slate-500">Select a backend-calculated report period and review your summary.</p></div>
    <div className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-2 md:grid-cols-3">{reportTabs.map((tab) => <button key={tab.value} onClick={() => { setType(tab.value); aiSummary.reset() }} className={cn('rounded-xl px-4 py-3 text-left transition', type === tab.value ? 'bg-forest-800 text-white shadow-button' : 'hover:bg-forest-50')}><span className="block text-sm font-bold">{tab.label}</span><span className={cn('mt-0.5 block text-xs', type === tab.value ? 'text-forest-100' : 'text-slate-400')}>{tab.description}</span></button>)}</div>
    <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><label className="text-sm font-semibold text-slate-700">Reference date<input type="date" required max={todayIso()} value={date} onChange={(event) => { if (event.target.value) { setDate(event.target.value); aiSummary.reset() } }} className="mt-2 block min-h-11 rounded-xl border border-slate-200 bg-white px-3 outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-100" /></label>{period && <p className="text-sm font-semibold text-slate-500">Reporting period: <span className="text-slate-800">{formatDate(period.startDate)} – {formatDate(period.endDate)}</span></p>}</div>
    <div className="mt-7">{query.isLoading ? <LoadingCards /> : query.isError ? <ErrorState message="We couldn't generate this report." retry={() => query.refetch()} /> : !summary || summary.total === 0 ? <EmptyState title="No readings in this period" description="There is nothing to calculate yet. Choose another date or add readings first." /> : <div className="space-y-6"><ReportSummary summary={summary} />{daily ? <Card className="p-5 sm:p-7"><h2 className="text-xl font-bold text-slate-950">Daily detail</h2><p className="mt-1 text-sm text-slate-500">Recorded values by time slot for {formatDate(date)}.</p><div className="mt-5"><GlucoseChart readings={daily.readings} /></div></Card> : <RangeVisualization summary={summary} />}</div>}</div>
    <div className="mt-6 flex gap-3 rounded-2xl bg-slate-100 p-4 text-xs leading-5 text-slate-500"><BarChart3 className="mt-0.5 size-4 shrink-0 text-forest-700" /><p>Date ranges and aggregate values come directly from the Sweety API. The visual presentation does not replace clinical guidance.</p></div>
    {summary && summary.total > 0 && <div className="mt-6 space-y-4"><Button variant="secondary" onClick={() => aiSummary.mutate()} disabled={aiSummary.isPending}>{aiSummary.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Explain this verified report</Button>{aiSummary.data && <AiResponsePanel response={aiSummary.data.interpretation} title="AI report explanation" />}</div>}
  </div>
}
