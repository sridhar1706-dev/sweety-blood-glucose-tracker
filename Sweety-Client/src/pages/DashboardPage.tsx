import { useQuery } from '@tanstack/react-query'
import { Activity, ArrowDown, ArrowUp, CalendarDays, Plus } from 'lucide-react'
import { reportsApi } from '../api/reports'
import { GlucoseChart } from '../components/dashboard/GlucoseChart'
import { SummaryCard } from '../components/dashboard/SummaryCard'
import { ReadingDialogs } from '../components/readings/ReadingDialogs'
import { ReadingTable } from '../components/readings/ReadingTable'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState, LoadingCards } from '../components/ui/QueryState'
import { useReadingActions } from '../hooks/useReadingActions'
import { useAuth } from '../hooks/useAuth'
import { formatLongDate, todayIso } from '../lib/date'

export function DashboardPage() {
  const { user } = useAuth()
  const actions = useReadingActions()
  const today = todayIso()
  const report = useQuery({ queryKey: ['reports', 'daily', today], queryFn: () => reportsApi.daily(today) })
  const firstName = user?.name.split(' ')[0] ?? 'there'
  const readings = report.data?.readings ?? []

  return <div>
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-forest-700">{formatLongDate()}</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Good to see you, {firstName}.</h1><p className="mt-2 text-sm text-slate-500">Here is your glucose routine for today.</p></div><Button onClick={actions.openAdd}><Plus className="size-4" /> Add reading</Button></div>
    {report.isLoading ? <div className="mt-8"><LoadingCards /></div> : report.isError ? <div className="mt-8"><ErrorState message="We couldn't load today's overview." retry={() => report.refetch()} /></div> : <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Today's average" value={report.data?.summary.average ?? null} unit="mg/dL" icon={Activity} /><SummaryCard label="Today's highest" value={report.data?.summary.highest ?? null} unit="mg/dL" icon={ArrowUp} tone="rose" /><SummaryCard label="Today's lowest" value={report.data?.summary.lowest ?? null} unit="mg/dL" icon={ArrowDown} tone="blue" /><SummaryCard label="Today's readings" value={report.data?.summary.total ?? 0} icon={CalendarDays} tone="amber" /></div>
      {readings.length === 0 ? <div className="mt-6"><EmptyState title="Start today's glucose story" description="Add your first reading and this dashboard will turn it into a clear daily view." action={<Button onClick={actions.openAdd}><Plus className="size-4" /> Add first reading</Button>} /></div> : <>
        <Card className="mt-6 p-5 sm:p-7"><div><h2 className="text-xl font-bold text-slate-950">Daily glucose pattern</h2><p className="mt-1 text-sm text-slate-500">Your values across the four supported time slots.</p></div><div className="mt-5"><GlucoseChart readings={readings} /></div><p className="mt-2 text-xs text-slate-400">Reference labels are configurable visual guides and are not medical advice.</p></Card>
        <section className="mt-8"><div className="mb-4"><h2 className="text-xl font-bold text-slate-950">Today's readings</h2><p className="mt-1 text-sm text-slate-500">Review and manage each entry.</p></div><ReadingTable readings={readings} onEdit={actions.openEdit} onDelete={actions.setDeleting} /></section>
      </>}
    </>}
    <ReadingDialogs actions={actions} />
  </div>
}
