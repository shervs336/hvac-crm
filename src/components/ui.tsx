import clsx from 'clsx'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import type { ActivityType } from '../lib/types'
import { formatDistanceToNow } from 'date-fns'
import { Bot, CircleDollarSign, FileText, Mail, MessageSquare, Phone, StickyNote, Wrench, Receipt } from 'lucide-react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

const BADGE: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-700',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  violet: 'bg-violet-50 text-violet-700',
}
export function Badge({ color = 'slate', children }: { color?: keyof typeof BADGE; children: ReactNode }) {
  return <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', BADGE[color])}>{children}</span>
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 pt-[8vh]" onMouseDown={onClose}>
      <div className={clsx('card w-full p-6', wide ? 'max-w-2xl' : 'max-w-md')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn-ghost p-1" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toast() {
  const toast = useStore((s) => s.toast)
  if (!toast) return null
  return (
    <div className="no-print fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">{toast}</div>
  )
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span className={clsx('inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white', className ?? 'bg-slate-400')}>
      {initials}
    </span>
  )
}

const ACT_ICON: Record<ActivityType, { icon: typeof Phone; cls: string }> = {
  call: { icon: Phone, cls: 'bg-sky-100 text-sky-700' },
  email: { icon: Mail, cls: 'bg-sky-100 text-sky-700' },
  sms: { icon: MessageSquare, cls: 'bg-sky-100 text-sky-700' },
  note: { icon: StickyNote, cls: 'bg-slate-100 text-slate-600' },
  quote: { icon: FileText, cls: 'bg-amber-100 text-amber-700' },
  job: { icon: Wrench, cls: 'bg-brand-100 text-brand-700' },
  invoice: { icon: Receipt, cls: 'bg-violet-100 text-violet-700' },
  payment: { icon: CircleDollarSign, cls: 'bg-emerald-100 text-emerald-700' },
  automation: { icon: Bot, cls: 'bg-orange-100 text-orange-700' },
}

export function ActivityItem({ type, text, at, sub }: { type: ActivityType; text: string; at: string; sub?: ReactNode }) {
  const { icon: Icon, cls } = ACT_ICON[type]
  return (
    <li className="flex gap-3">
      <span className={clsx('mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full', cls)}>
        <Icon size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-700">{text}</p>
        <p className="text-xs text-slate-400">
          {sub}
          {sub && ' · '}
          {formatDistanceToNow(new Date(at), { addSuffix: true })}
        </p>
      </div>
    </li>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">{children}</div>
}
