import { Bot, FlaskConical, ShieldAlert } from 'lucide-react'
import type { AiResponse } from '../../types/ai'
import { Card } from '../ui/Card'

export function AiResponsePanel({ response, title = 'AI companion response' }: { response: AiResponse; title?: string }) {
  const restricted = response.safety.status !== 'safe'
  return <Card className="overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-forest-50 to-white px-5 py-4 sm:px-6">
      <div className="flex items-center gap-2 font-bold text-slate-950"><Bot className="size-5 text-forest-700" />{title}</div>
      <div className="flex gap-2">
        {response.isMock && <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800"><FlaskConical className="size-3.5" /> Simulated AI</span>}
        {restricted && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900"><ShieldAlert className="size-3.5" /> Safety response</span>}
      </div>
    </div>
    <div className="p-5 sm:p-6"><p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{response.content}</p><p className="mt-4 text-xs text-slate-400">Provider: {response.provider} · Safety: {response.safety.status}</p></div>
  </Card>
}
