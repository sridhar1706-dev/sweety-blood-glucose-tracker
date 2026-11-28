import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'

export function LoadingCards() { return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-32 animate-pulse rounded-3xl bg-slate-200/60" />)}</div> }
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) { return <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center"><AlertCircle className="mx-auto size-6 text-rose-600" /><p className="mt-3 font-semibold text-rose-900">{message}</p>{retry && <Button variant="secondary" className="mt-4" onClick={retry}><RefreshCw className="size-4" /> Try again</Button>}</div> }
