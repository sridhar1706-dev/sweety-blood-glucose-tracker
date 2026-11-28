import {
  Activity,
  ArrowRight,
  Check,
  MonitorSmartphone,
  ShieldCheck,
} from 'lucide-react'
import { Brand } from './components/brand/Brand'
import { Button } from './components/ui/Button'
import { Card } from './components/ui/Card'
import { env } from './config/env'

const foundations = [
  {
    icon: ShieldCheck,
    title: 'Calm by design',
    description:
      'Clear hierarchy and restrained color keep health information easy to scan.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Responsive from the start',
    description:
      'The spacing, type, and component system scales from mobile to desktop.',
  },
  {
    icon: Activity,
    title: 'Built around real data',
    description:
      'Typed models mirror the verified backend contract without placeholder readings.',
  },
]

function App() {
  const scrollToFoundation = () => {
    document
      .getElementById('foundation')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas text-slate-700">
      <div className="ambient-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-mint-200/35 blur-3xl" />

      <header className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:px-10">
        <Brand />
        <span className="rounded-full border border-forest-100 bg-white/80 px-3 py-1.5 text-xs font-semibold text-forest-800 shadow-sm backdrop-blur">
          Frontend foundation
        </span>
      </header>

      <main className="relative mx-auto w-full max-w-7xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16 lg:px-10 lg:pb-24">
        <section className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-mint-200 bg-mint-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-forest-800">
              <Check aria-hidden="true" className="size-3.5" />
              Thoughtful health tracking
            </div>
            <h1 className="max-w-xl text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-slate-950 sm:text-6xl">
              A calmer way to understand your routine.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Sweety is being shaped into a focused health companion where every
              reading is clear, private, and useful without visual noise.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button onClick={scrollToFoundation}>
                Explore the foundation
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
              <span className="text-sm font-medium text-slate-500">
                API contract connected at{' '}
                <span className="font-semibold text-slate-700">
                  {env.apiBaseUrl}
                </span>
              </span>
            </div>
          </div>

          <Card className="relative overflow-hidden p-5 sm:p-7">
            <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-forest-800 via-emerald-500 to-mint-300" />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-700">
                  Interface preview
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-950">
                  Today at a glance
                </h2>
              </div>
              <span className="rounded-full bg-mint-50 px-3 py-1.5 text-xs font-semibold text-forest-800">
                Live data only
              </span>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {['Average', 'Highest', 'Lowest', 'Readings'].map((label) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-100 bg-surface-muted p-3.5"
                >
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-400">
                    —
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-forest-200 bg-mint-50/60 px-6 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-white text-forest-800 shadow-sm">
                <Activity aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-4 text-sm font-bold text-slate-900">
                Your readings will shape this view
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-slate-500">
                Empty states stay honest. Charts and statistics appear only when
                the API returns real data.
              </p>
            </div>
          </Card>
        </section>

        <section
          id="foundation"
          aria-labelledby="foundation-title"
          className="scroll-mt-8 pt-20 lg:pt-28"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-forest-700">Design foundation</p>
            <h2
              id="foundation-title"
              className="mt-2 text-3xl font-bold tracking-[-0.035em] text-slate-950 sm:text-4xl"
            >
              One system, every screen.
            </h2>
            <p className="mt-3 leading-7 text-slate-600">
              Reusable tokens and accessible components keep future pages
              consistent while the application grows.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {foundations.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-6 transition-transform duration-200 hover:-translate-y-0.5">
                <span className="grid size-10 place-items-center rounded-xl bg-forest-50 text-forest-800">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {description}
                </p>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
