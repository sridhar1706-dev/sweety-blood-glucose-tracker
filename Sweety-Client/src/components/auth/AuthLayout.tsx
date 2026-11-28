import { Activity, ShieldCheck, Sparkles } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { Brand } from '../brand/Brand'

export function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-forest-950 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-20 ambient-grid" />
        <div className="absolute -bottom-32 -right-24 size-[30rem] rounded-full bg-emerald-400/20 blur-3xl" />
        <Brand className="relative [&_span]:text-white" />
        <div className="relative my-auto max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-mint-200">
            <Sparkles className="size-3.5" /> Your daily rhythm, made clearer
          </span>
          <h1 className="mt-6 text-5xl font-bold leading-tight tracking-[-0.045em]">Small readings.<br />A clearer routine.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-forest-100">A calm, private space to record blood glucose readings and understand everyday patterns.</p>
          <div className="mt-10 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><ShieldCheck className="size-5 text-mint-300" /><p className="mt-3 text-sm font-semibold">Secure personal records</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><Activity className="size-5 text-mint-300" /><p className="mt-3 text-sm font-semibold">Simple daily insights</p></div>
          </div>
        </div>
        <p className="relative text-xs text-forest-200">For tracking only — not a medical diagnosis.</p>
      </section>
      <section className="flex min-h-screen items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md"><div className="mb-10 lg:hidden"><Brand /></div><Outlet /></div>
      </section>
    </div>
  )
}
