import {
  Activity,
  BarChart3,
  Bot,
  ChartNoAxesCombined,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Salad,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Brand } from '../brand/Brand'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../lib/cn'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/readings', label: 'Reading history', icon: Activity },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/ai/chat', label: 'Health chat', icon: Bot, ai: true },
  { to: '/ai/analyzer', label: 'AI analyzer', icon: ChartNoAxesCombined, ai: true },
  { to: '/ai/nutrition', label: 'Nutrition guide', icon: Salad, ai: true },
  { to: '/ai/lifestyle', label: 'Lifestyle coach', icon: HeartHandshake, ai: true },
  { to: '/account', label: 'Account', icon: UserRound },
]

function Navigation({ onSelect }: { onSelect?: () => void }) {
  return (
    <nav className="mt-8 space-y-1" aria-label="Primary navigation">
      {links.map(({ to, label, icon: Icon, ai }, index) => (
        <div key={to}>{ai && !links[index - 1]?.ai && <p className="mb-2 mt-6 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">AI companion</p>}<NavLink
          to={to}
          end={to === '/'}
          onClick={onSelect}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
              isActive
                ? 'bg-forest-800 text-white shadow-button'
                : 'text-slate-600 hover:bg-forest-50 hover:text-forest-900',
            )
          }
        >
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </NavLink></div>
      ))}
    </nav>
  )
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    void Promise.resolve()
      .then(() => logout())
      .catch(() => undefined)
      .finally(() => {
        setMenuOpen(false)
        navigate('/login', { replace: true })
      })
  }

  return (
    <div className="min-h-screen bg-canvas text-slate-700">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200/80 bg-white p-6 lg:flex lg:flex-col">
        <Brand />
        <Navigation />
        <div className="mt-auto rounded-2xl bg-forest-50 p-3">
          <p className="truncate text-sm font-bold text-slate-900">{user?.name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
          <button onClick={handleLogout} className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 hover:bg-white hover:text-rose-700">
            <LogOut className="size-4" /> Logout
          </button>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-18 items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur sm:px-8 lg:px-10">
          <button onClick={() => setMenuOpen(true)} className="grid size-11 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden" aria-label="Open navigation">
            <Menu className="size-5" />
          </button>
          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Personal health space</p>
          </div>
          <div className="flex size-10 items-center justify-center rounded-full bg-forest-100 font-bold text-forest-800" aria-label={`${user?.name ?? 'User'} account`}>
            {user?.name?.charAt(0).toUpperCase() ?? 'U'}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-5 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/35 backdrop-blur-sm" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
          <aside className="relative flex h-full w-[min(85vw,20rem)] flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button onClick={() => setMenuOpen(false)} className="grid size-10 place-items-center rounded-xl hover:bg-slate-100" aria-label="Close navigation"><X className="size-5" /></button>
            </div>
            <Navigation onSelect={() => setMenuOpen(false)} />
            <button onClick={handleLogout} className="mt-auto flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><LogOut className="size-5" /> Logout</button>
          </aside>
        </div>
      )}
    </div>
  )
}
