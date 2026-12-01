import clsx from 'clsx'
import { Bot, CalendarDays, FileText, Kanban, LayoutDashboard, Menu, Receipt, RotateCcw, Smartphone, Snowflake, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import { COMPANY } from '../lib/utils'
import { Toast } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/quotes', label: 'Quotes', icon: FileText },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/invoices', label: 'Invoices', icon: Receipt },
  { to: '/automations', label: 'Automations', icon: Bot },
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const resetDemo = useStore((s) => s.resetDemo)
  const showToast = useStore((s) => s.showToast)
  const nav = useNavigate()

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-heat-500 text-white">
          <Snowflake size={18} />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">{COMPANY.short}</div>
          <div className="text-[11px] text-slate-400">Field Service CRM</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
              )
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-2 border-t border-white/10 p-3">
        <button onClick={() => nav('/tech')} className="flex w-full items-center gap-3 rounded-lg bg-heat-500/15 px-3 py-2 text-sm font-medium text-orange-300 hover:bg-heat-500/25">
          <Smartphone size={17} />
          Technician app
        </button>
        <button
          onClick={() => {
            if (confirm('Reset all demo data to its original state?')) {
              resetDemo()
              showToast('Demo data reset')
              nav('/')
            }
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-slate-200"
        >
          <RotateCcw size={16} />
          Reset demo data
        </button>
        <div className="flex items-center gap-2.5 px-3 pt-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white">SO</span>
          <div className="leading-tight">
            <div className="text-xs font-medium text-slate-200">Sam Ortiz</div>
            <div className="text-[11px] text-slate-500">Office manager · Admin</div>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-full">
      <aside className="no-print hidden w-60 shrink-0 bg-slate-900 lg:block">{sidebar}</aside>
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/50" />
          <aside className="relative h-full w-64 bg-slate-900" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button className="btn-ghost p-1.5" onClick={() => setOpen(true)} aria-label="Menu">
            <Menu size={20} />
          </button>
          <span className="font-semibold">{COMPANY.short}</span>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
      <Toast />
    </div>
  )
}
