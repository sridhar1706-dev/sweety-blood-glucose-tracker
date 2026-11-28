import { useMutation } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '../../api/client'
import type { AiEducationResult } from '../../types/ai'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { AiFeatureHeader } from './AiFeatureHeader'
import { AiResponsePanel } from './AiResponsePanel'
import { AiSafetyNotice } from './AiSafetyNotice'

interface Props {
  title: string
  description: string
  icon: LucideIcon
  prompt: string
  suggestions: string[]
  submit: (question: string) => Promise<AiEducationResult>
}

export function AiQuestionPage({ title, description, icon, prompt, suggestions, submit }: Props) {
  const [question, setQuestion] = useState('')
  const mutation = useMutation({
    mutationFn: submit,
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const value = question.trim()
    if (!value) return
    mutation.mutate(value)
  }

  return <div className="space-y-7">
    <AiFeatureHeader title={title} description={description} icon={icon} />
    <AiSafetyNotice />
    <Card className="p-5 sm:p-7">
      <form onSubmit={handleSubmit}>
        <label htmlFor="ai-question" className="text-sm font-bold text-slate-900">{prompt}</label>
        <textarea id="ai-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={2000} rows={5} placeholder="Ask a general educational question…" className="mt-3 w-full resize-y rounded-2xl border border-slate-200 bg-surface-muted p-4 text-sm leading-6 outline-none transition focus:border-forest-500 focus:bg-white focus:ring-4 focus:ring-forest-100" />
        <div className="mt-3 flex flex-wrap gap-2">{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => setQuestion(suggestion)} className="rounded-full border border-forest-200 bg-forest-50 px-3 py-1.5 text-left text-xs font-semibold text-forest-800 hover:bg-forest-100">{suggestion}</button>)}</div>
        <div className="mt-5 flex items-center justify-between gap-3"><span className="text-xs text-slate-400">{question.length}/2000</span><Button type="submit" disabled={!question.trim() || mutation.isPending}>{mutation.isPending ? <><LoaderCircle className="size-4 animate-spin" /> Preparing response</> : <>Ask Sweety <ArrowRight className="size-4" /></>}</Button></div>
      </form>
    </Card>
    {mutation.data && <><AiResponsePanel response={mutation.data.response} />{mutation.data.context.personalDataUsed && <p className="text-center text-xs text-slate-500">This response used a summary of {mutation.data.context.readingCount} authorized recent reading{mutation.data.context.readingCount === 1 ? '' : 's'}.</p>}</>}
  </div>
}
