import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

export function Modal({ open, title, description, onClose, children }: { open: boolean; title: string; description?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, onClose])

  if (!open) return null
  return <div className="fixed inset-0 z-50 grid place-items-end p-0 sm:place-items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <button className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={onClose} aria-label="Close dialog" />
    <div className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-7">
      <button onClick={onClose} className="absolute right-5 top-5 grid size-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="size-5" /></button>
      <h2 id="modal-title" className="pr-12 text-2xl font-bold tracking-tight text-slate-950">{title}</h2>
      {description && <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
}
