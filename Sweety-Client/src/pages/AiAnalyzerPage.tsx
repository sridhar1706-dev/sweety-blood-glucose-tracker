import { useQuery } from '@tanstack/react-query'
import { Activity, CalendarRange, ChartNoAxesCombined, Gauge, LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { aiApi, type AnalyzerParams } from '../api/ai'
import { AiFeatureHeader } from '../components/ai/AiFeatureHeader'
import { AiResponsePanel } from '../components/ai/AiResponsePanel'
import { AiSafetyNotice } from '../components/ai/AiSafetyNotice'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/QueryState'
import { formatDate, todayIso } from '../lib/date'
import type { AnalysisPeriod } from '../types/ai'
import type { LucideIcon } from 'lucide-react'

const periods: Array<{ value: AnalysisPeriod; label: string }> = [{ value: 'recent', label: 'Recent 14 days' }, { value: 'daily', label: 'One day' }, { value: 'weekly', label: 'Seven days' }, { value: 'monthly', label: 'Month to date' }, { value: 'range', label: 'Custom range' }]

export function AiAnalyzerPage() {
  const [period, setPeriod] = useState<AnalysisPeriod>('recent')
  const [date, setDate] = useState(todayIso())
  const [dateFrom, setDateFrom] = useState(todayIso())
  const [dateTo, setDateTo] = useState(todayIso())
  const [params, setParams] = useState<AnalyzerParams>({ period: 'recent' })
  const query = useQuery({ queryKey: ['ai', 'analyzer', params], queryFn: () => aiApi.analyzer(params) })
  const analyze = (event: FormEvent) => {
    event.preventDefault()
    setParams(period === 'range' ? { period, dateFrom, dateTo } : period === 'recent' ? { period } : { period, date })
  }
  const analysis = query.data?.analysis
  const stats: Array<{ label: string; value: number | null; unit: string; icon: LucideIcon }> = analysis ? [
    { label: 'Average', value: analysis.summary.average, unit: 'mg/dL', icon: Gauge },
    { label: 'Highest', value: analysis.summary.highest, unit: 'mg/dL', icon: Activity },
    { label: 'Lowest', value: analysis.summary.lowest, unit: 'mg/dL', icon: Activity },
    { label: 'Tracked', value: analysis.tracking.completenessPercent, unit: '%', icon: CalendarRange },
  ] : []

  return <div className="space-y-7">
    <AiFeatureHeader title="Glucose analyzer" description="Review backend-calculated patterns from your own recorded data. Statistics are deterministic; AI only explains the verified results." icon={ChartNoAxesCombined} />
    <AiSafetyNotice />
    <Card className="p-5 sm:p-6"><form onSubmit={analyze} className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
      <label className="text-sm font-bold text-slate-800">Analysis period<select value={period} onChange={(event) => setPeriod(event.target.value as AnalysisPeriod)} className="mt-2 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-100">{periods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      {period === 'range' ? <div className="grid grid-cols-2 gap-3"><label className="text-sm font-bold text-slate-800">From<input type="date" required max={todayIso()} value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3" /></label><label className="text-sm font-bold text-slate-800">To<input type="date" required min={dateFrom} max={todayIso()} value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3" /></label></div> : period === 'recent' ? <div className="rounded-xl bg-forest-50 p-3 text-sm text-forest-800">Uses the latest 14-day window.</div> : <label className="text-sm font-bold text-slate-800">Reference date<input type="date" required max={todayIso()} value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 block min-h-11 w-full rounded-xl border border-slate-200 px-3" /></label>}
      <Button type="submit" disabled={query.isFetching}>{query.isFetching ? <LoaderCircle className="size-4 animate-spin" /> : <Activity className="size-4" />} Analyze</Button>
    </form></Card>
    {query.isError ? <ErrorState message="We couldn't analyze this period." retry={() => query.refetch()} /> : query.isLoading || !analysis ? <div className="h-48 animate-pulse rounded-3xl bg-slate-200/60" /> : analysis.summary.count === 0 ? <><EmptyState title="No readings in this period" description="Choose another period or record a reading before asking Sweety to describe patterns." /><AiResponsePanel response={query.data!.interpretation} /></> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, unit, icon: Icon }) => <Card key={label} className="p-5"><Icon className="size-5 text-forest-700" /><p className="mt-4 text-sm font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-950">{value} <span className="text-sm font-medium text-slate-400">{unit}</span></p></Card>)}</div>
      <Card className="p-5 sm:p-7"><h2 className="text-xl font-bold text-slate-950">Recorded daily averages</h2><p className="mt-1 text-sm text-slate-500">{formatDate(analysis.range.startDate)} – {formatDate(analysis.range.endDate)} · missing days remain missing.</p><div className="mt-6 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={analysis.daily}><CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" /><XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} fontSize={12} /><YAxis domain={['dataMin - 10', 'dataMax + 10']} fontSize={12} /><Tooltip /><Line type="monotone" dataKey="average" stroke="#226d48" strokeWidth={3} dot={{ fill: '#226d48', r: 4 }} connectNulls={false} /></LineChart></ResponsiveContainer></div></Card>
      <Card className="p-5 sm:p-7"><h2 className="text-xl font-bold text-slate-950">Time-slot comparison</h2><p className="mt-1 text-sm text-slate-500">Only slots with recorded values contribute to these backend-calculated averages.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{analysis.timeSlots.map((slot) => <div key={slot.timeSlot} className="rounded-2xl border border-slate-200 bg-surface-muted p-4"><p className="text-sm font-bold text-slate-800">{slot.timeSlot}</p><p className="mt-3 text-2xl font-bold text-slate-950">{slot.average ?? '—'} <span className="text-xs font-medium text-slate-400">mg/dL avg</span></p><p className="mt-1 text-xs text-slate-500">{slot.count} reading{slot.count === 1 ? '' : 's'}</p></div>)}</div></Card>
      <AiResponsePanel response={query.data!.interpretation} title="Pattern explanation" />
      <Card className="p-5"><h2 className="font-bold text-slate-950">Analysis limitations</h2><ul className="mt-3 space-y-2 text-sm text-slate-500">{analysis.limitations.map((item) => <li key={item}>• {item}</li>)}</ul></Card>
    </>}
  </div>
}
