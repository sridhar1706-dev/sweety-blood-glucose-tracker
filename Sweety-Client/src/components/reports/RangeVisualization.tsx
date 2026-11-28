import type { GlucoseSummary } from '../../types/api'

export function RangeVisualization({ summary }: { summary: GlucoseSummary }) {
  if (summary.total === 0 || summary.lowest === null || summary.highest === null || summary.average === null) return null
  const width = Math.max(summary.highest - summary.lowest, 1)
  const averagePosition = Math.min(100, Math.max(0, ((summary.average - summary.lowest) / width) * 100))
  return <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold text-slate-950">Range overview</h2><p className="mt-1 text-sm text-slate-500">A visual comparison of the backend-calculated minimum, average, and maximum.</p><div className="mt-10 px-3"><div className="relative h-3 rounded-full bg-linear-to-r from-sky-300 via-emerald-400 to-rose-400"><span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-forest-900 shadow" style={{ left: `${averagePosition}%` }} /><span className="absolute left-0 top-6 text-xs font-semibold text-slate-500">{summary.lowest} low</span><span className="absolute right-0 top-6 text-xs font-semibold text-slate-500">{summary.highest} high</span><span className="absolute top-[-2rem] -translate-x-1/2 rounded-lg bg-forest-900 px-2 py-1 text-xs font-bold text-white" style={{ left: `${averagePosition}%` }}>{summary.average} avg</span></div></div><p className="mt-12 text-xs text-slate-400">This display supports personal tracking and is not a diagnostic interpretation.</p></div>
}
