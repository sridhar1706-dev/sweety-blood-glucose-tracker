import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { readingsApi } from '../api/readings'
import { ReadingDialogs } from '../components/readings/ReadingDialogs'
import { ReadingTable } from '../components/readings/ReadingTable'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/QueryState'
import { useReadingActions } from '../hooks/useReadingActions'
import { todayIso } from '../lib/date'

export function ReadingsPage() {
  const [date, setDate] = useState('')
  const [page, setPage] = useState(1)
  const actions = useReadingActions()
  const query = useQuery({ queryKey: ['readings', { date, page }], queryFn: () => readingsApi.list({ date: date || undefined, page, limit: 10 }), placeholderData: keepPreviousData })
  const readings = query.data?.readings ?? []
  const pagination = query.data?.pagination
  const changeDate = (value: string) => { setDate(value); setPage(1) }

  return <div>
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-forest-700">Reading history</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Your glucose timeline</h1><p className="mt-2 text-sm text-slate-500">Filter, review, and update your recorded values.</p></div><Button onClick={actions.openAdd}><Plus className="size-4" /> Add reading</Button></div>
    <div className="mt-8 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"><label className="text-sm font-semibold text-slate-700">Filter by date<input value={date} max={todayIso()} onChange={(event) => changeDate(event.target.value)} type="date" className="mt-2 block min-h-11 rounded-xl border border-slate-200 px-3 outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-100" /></label>{date && <Button variant="quiet" onClick={() => changeDate('')}><RotateCcw className="size-4" /> Clear filter</Button>}</div>
    <div className="mt-5">{query.isLoading ? <div className="h-80 animate-pulse rounded-3xl bg-slate-200/60" /> : query.isError ? <ErrorState message="We couldn't load your readings." retry={() => query.refetch()} /> : readings.length === 0 ? <EmptyState title={date ? 'No readings on this date' : 'No readings yet'} description={date ? 'Try another date or add a reading for this day.' : 'Add your first glucose reading to begin your history.'} action={<Button onClick={actions.openAdd}><Plus className="size-4" /> Add reading</Button>} /> : <ReadingTable readings={readings} onEdit={actions.openEdit} onDelete={actions.setDeleting} />}</div>
    {pagination && pagination.totalPages > 1 && <div className="mt-5 flex items-center justify-between"><p className="text-sm text-slate-500">Page {pagination.page} of {pagination.totalPages} · {pagination.total} readings</p><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft className="size-4" /> Previous</Button><Button variant="secondary" disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight className="size-4" /></Button></div></div>}
    <ReadingDialogs actions={actions} />
  </div>
}
