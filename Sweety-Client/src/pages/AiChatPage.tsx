import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, LoaderCircle, MessageCircleHeart, MoreHorizontal, Pencil, Plus, Send, Trash2, UserRound } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { aiApi } from '../api/ai'
import { getApiErrorMessage } from '../api/client'
import { AiFeatureHeader } from '../components/ai/AiFeatureHeader'
import { AiSafetyNotice } from '../components/ai/AiSafetyNotice'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { cn } from '../lib/cn'
import type { AiConversation } from '../types/ai'

export function AiChatPage() {
  const client = useQueryClient()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState<AiConversation | null>(null)
  const [title, setTitle] = useState('')
  const [deleting, setDeleting] = useState<AiConversation | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const conversations = useQuery({ queryKey: ['ai', 'chat', 'conversations'], queryFn: aiApi.listConversations })
  const activeId = selectedId ?? conversations.data?.conversations[0]?.id ?? null
  const messages = useQuery({ queryKey: ['ai', 'chat', activeId, 'messages'], queryFn: () => aiApi.listMessages(activeId!), enabled: activeId !== null })
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.data])

  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['ai', 'chat', 'conversations'] }),
      client.invalidateQueries({ queryKey: ['ai', 'chat', activeId, 'messages'] }),
    ])
  }
  const create = useMutation({
    mutationFn: () => aiApi.createConversation(),
    onSuccess: async (conversation) => { setSelectedId(conversation.id); await refresh() },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const send = useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) => aiApi.sendMessage(id, content, crypto.randomUUID()),
    onSuccess: async () => { setMessage(''); await refresh() },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const rename = useMutation({
    mutationFn: ({ id, value }: { id: number; value: string }) => aiApi.renameConversation(id, value),
    onSuccess: async () => { setEditing(null); await refresh(); toast.success('Conversation renamed') },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const remove = useMutation({
    mutationFn: (id: number) => aiApi.deleteConversation(id),
    onSuccess: async () => { if (activeId === deleting?.id) setSelectedId(null); setDeleting(null); await refresh(); toast.success('Conversation deleted') },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const content = message.trim()
    if (activeId && content) send.mutate({ id: activeId, content })
  }

  return <div className="space-y-7">
    <AiFeatureHeader title="Health chat" description="A private, persistent space for general health education. Sweety can explain your authorized tracking context when relevant, with deterministic safety checks first." icon={MessageCircleHeart} />
    <AiSafetyNotice />
    <div className="grid min-h-[36rem] gap-5 xl:grid-cols-[19rem_1fr]">
      <Card className="flex max-h-[42rem] flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 p-4"><h2 className="font-bold text-slate-950">Conversations</h2><button onClick={() => create.mutate()} disabled={create.isPending} aria-label="New conversation" className="grid size-10 place-items-center rounded-xl bg-forest-800 text-white hover:bg-forest-900 disabled:opacity-50"><Plus className="size-5" /></button></div>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">{conversations.isLoading ? <div className="h-24 animate-pulse rounded-2xl bg-slate-100" /> : conversations.data?.conversations.length ? conversations.data.conversations.map((conversation) => <div key={conversation.id} className={cn('group flex items-center rounded-xl', activeId === conversation.id ? 'bg-forest-50' : 'hover:bg-slate-50')}><button onClick={() => setSelectedId(conversation.id)} className="min-w-0 flex-1 px-3 py-3 text-left"><span className="block truncate text-sm font-bold text-slate-800">{conversation.title}</span><span className="mt-1 block text-xs text-slate-400">{conversation.message_count ?? 0} messages</span></button><button onClick={() => { setEditing(conversation); setTitle(conversation.title) }} aria-label={`Rename ${conversation.title}`} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-forest-700"><Pencil className="size-4" /></button><button onClick={() => setDeleting(conversation)} aria-label={`Delete ${conversation.title}`} className="mr-1 grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-rose-700"><Trash2 className="size-4" /></button></div>) : <div className="p-4 text-center text-sm text-slate-500">Start your first conversation.</div>}</div>
      </Card>
      <Card className="flex min-h-[36rem] max-h-[42rem] flex-col overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><div className="grid size-9 place-items-center rounded-xl bg-forest-100 text-forest-800"><Bot className="size-5" /></div><div><h2 className="font-bold text-slate-950">Sweety companion</h2><p className="text-xs text-slate-400">Simulated AI · educational only</p></div><MoreHorizontal className="ml-auto size-5 text-slate-300" /></div>
        <div className="flex-1 space-y-4 overflow-y-auto bg-surface-muted p-4 sm:p-6" aria-live="polite">{!activeId ? <EmptyState title="Choose or start a conversation" description="Your educational chats will appear here and remain available for later review." /> : messages.isLoading ? <div className="h-28 animate-pulse rounded-2xl bg-slate-200/60" /> : messages.data?.messages.length ? messages.data.messages.map((item) => <div key={item.id} className={cn('flex gap-3', item.role === 'user' && 'flex-row-reverse')}><div className={cn('grid size-8 shrink-0 place-items-center rounded-xl', item.role === 'assistant' ? 'bg-forest-800 text-white' : 'bg-slate-200 text-slate-700')}>{item.role === 'assistant' ? <Bot className="size-4" /> : <UserRound className="size-4" />}</div><div className={cn('max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm', item.role === 'assistant' ? 'rounded-tl-sm border border-slate-200 bg-white text-slate-700' : 'rounded-tr-sm bg-forest-800 text-white')}><p className="whitespace-pre-wrap">{item.content}</p>{item.role === 'assistant' && item.is_mock && <span className="mt-2 block text-[11px] font-bold uppercase tracking-wide text-violet-600">Simulated AI</span>}</div></div>) : <div className="mx-auto max-w-md py-12 text-center"><Bot className="mx-auto size-8 text-forest-700" /><h3 className="mt-4 font-bold text-slate-950">Ask a general health question</h3><p className="mt-2 text-sm leading-6 text-slate-500">Try asking about tracking habits, terminology, or general wellbeing. Do not use chat for emergencies.</p></div>}<div ref={bottomRef} /></div>
        <form onSubmit={submit} className="border-t border-slate-100 bg-white p-3 sm:p-4"><div className="flex items-end gap-2"><label className="sr-only" htmlFor="chat-message">Message</label><textarea id="chat-message" rows={2} maxLength={2000} disabled={!activeId || send.isPending} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask Sweety a general health question…" className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-slate-200 bg-surface-muted px-4 py-3 text-sm outline-none focus:border-forest-500 focus:bg-white focus:ring-4 focus:ring-forest-100" /><button type="submit" disabled={!activeId || !message.trim() || send.isPending} aria-label="Send message" className="grid size-12 shrink-0 place-items-center rounded-xl bg-forest-800 text-white shadow-button hover:bg-forest-900 disabled:opacity-50">{send.isPending ? <LoaderCircle className="size-5 animate-spin" /> : <Send className="size-5" />}</button></div></form>
      </Card>
    </div>
    <Modal open={Boolean(editing)} title="Rename conversation" onClose={() => setEditing(null)}><form onSubmit={(event) => { event.preventDefault(); if (editing && title.trim()) rename.mutate({ id: editing.id, value: title.trim() }) }}><label className="text-sm font-bold text-slate-800">Title<input autoFocus value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-100" /></label><div className="mt-5 flex justify-end gap-3"><Button variant="quiet" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={!title.trim() || rename.isPending}>Save</Button></div></form></Modal>
    <Modal open={Boolean(deleting)} title="Delete conversation?" description="This permanently removes the conversation and all of its messages." onClose={() => setDeleting(null)}><div className="flex justify-end gap-3"><Button variant="quiet" onClick={() => setDeleting(null)}>Keep it</Button><Button onClick={() => deleting && remove.mutate(deleting.id)} disabled={remove.isPending} className="bg-rose-700 hover:bg-rose-800">Delete</Button></div></Modal>
  </div>
}
