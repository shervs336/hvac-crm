import { differenceInDays, format, isSameDay, isSameMonth, startOfDay, startOfMonth, subDays, subMonths } from 'date-fns'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarClock, FileClock, Inbox, Receipt } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ActivityItem, Avatar, PageHeader } from '../components/ui'
import { TECHNICIANS, useStore } from '../lib/store'
import { LEAD_SOURCES } from '../lib/types'
import { money } from '../lib/utils'

export default function Dashboard() {
  const { leads, quotes, jobs, invoices, activities, customers } = useStore()
  const today = startOfDay(new Date())
  const custName = (id: string) => customers.find((c) => c.id === id)?.name ?? ''

  const stats = useMemo(() => {
    const paid = invoices.filter((i) => i.status === 'paid' && i.paidAt)
    const inRange = (from: Date, to: Date) =>
      paid.filter((i) => new Date(i.paidAt!) > from && new Date(i.paidAt!) <= to).reduce((s, i) => s + i.amount, 0)
    const end = new Date()
    const thisMonth = inRange(subDays(end, 30), end)
    const lastMonthSameDay = inRange(subDays(end, 60), subDays(end, 30))
    const since = subDays(today, 90)
    const decided = quotes.filter((q) => (q.status === 'accepted' || q.status === 'declined') && new Date(q.createdAt) >= since)
    const won = decided.filter((q) => q.status === 'accepted').length
    const recentPaid = paid.filter((i) => new Date(i.paidAt!) >= since)
    const avgJob = recentPaid.length ? recentPaid.reduce((s, i) => s + i.amount, 0) / recentPaid.length : 0
    const open = leads.filter((l) => ['new', 'quoted', 'booked'].includes(l.stage))
    const unpaid = invoices.filter((i) => i.status === 'unpaid')
    const overdue = unpaid.filter((i) => new Date(i.dueAt) < today)
    return {
      thisMonth,
      change: lastMonthSameDay ? ((thisMonth - lastMonthSameDay) / lastMonthSameDay) * 100 : 0,
      winRate: decided.length ? (won / decided.length) * 100 : 0,
      decided: decided.length,
      avgJob,
      openValue: open.reduce((s, l) => s + l.value, 0),
      openCount: open.length,
      ar: unpaid.reduce((s, i) => s + i.amount, 0),
      overdue,
    }
  }, [leads, quotes, invoices, today])

  const revenueByMonth = useMemo(() => {
    return Array.from({ length: 6 }, (_, k) => {
      const m = startOfMonth(subMonths(today, 5 - k))
      const total = invoices.filter((i) => i.paidAt && isSameMonth(new Date(i.paidAt), m)).reduce((s, i) => s + i.amount, 0)
      return { month: format(m, 'MMM'), revenue: Math.round(total) }
    })
  }, [invoices, today])

  const sources = useMemo(() => {
    const rows = LEAD_SOURCES.map((src) => {
      const ls = leads.filter((l) => l.source === src)
      const won = ls.filter((l) => l.stage === 'paid' || l.stage === 'done' || l.stage === 'booked')
      return { src, leads: ls.length, revenue: won.reduce((s, l) => s + l.value, 0) }
    }).sort((a, b) => b.revenue - a.revenue)
    const max = Math.max(...rows.map((r) => r.revenue), 1)
    return rows.map((r) => ({ ...r, pct: (r.revenue / max) * 100 }))
  }, [leads])

  const todaysJobs = jobs
    .filter((j) => j.start && isSameDay(new Date(j.start), today))
    .sort((a, b) => a.start!.localeCompare(b.start!))

  const attention = [
    ...leads.filter((l) => l.stage === 'new').map((l) => ({ key: l.id, icon: Inbox, text: `New inquiry: ${l.title}`, to: `/customers/${l.customerId}`, tone: 'text-sky-600' })),
    ...quotes
      .filter((q) => q.status === 'sent' && differenceInDays(new Date(q.expiresAt), today) <= 2)
      .map((q) => ({ key: q.id, icon: FileClock, text: `Quote #${q.number} for ${custName(q.customerId)} expires ${format(new Date(q.expiresAt), 'MMM d')}`, to: `/quotes/${q.id}`, tone: 'text-amber-600' })),
    ...jobs.filter((j) => !j.start && j.status !== 'completed').map((j) => ({ key: j.id, icon: CalendarClock, text: `Needs scheduling: ${j.title} — ${custName(j.customerId)}`, to: '/schedule', tone: 'text-brand-600' })),
    ...stats.overdue.map((i) => ({ key: i.id, icon: AlertTriangle, text: `Invoice #${i.number} overdue (${money(i.amount)}) — ${custName(i.customerId)}`, to: '/invoices', tone: 'text-red-600' })),
  ]

  return (
    <>
      <PageHeader title="Good morning, Sam" subtitle={`${format(today, 'EEEE, MMMM d')} · ${todaysJobs.length} jobs on the board today`} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <Kpi label="Revenue (30 days)" value={money(stats.thisMonth)} delta={stats.change} hint="vs. previous 30 days" />
        <Kpi label="Quote win rate" value={`${stats.winRate.toFixed(0)}%`} hint={`${stats.decided} quotes decided, last 90 days`} />
        <Kpi label="Average job value" value={money(stats.avgJob)} hint="paid jobs, last 90 days" />
        <Kpi label="Open pipeline" value={money(stats.openValue)} hint={`${stats.openCount} active deals`} />
        <Kpi label="Outstanding invoices" value={money(stats.ar)} hint={`${stats.overdue.length} overdue`} warn={stats.overdue.length > 0} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold">Revenue collected</h2>
          <p className="text-xs text-slate-500">Paid invoices by month</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByMonth} margin={{ left: 4, right: 4 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="#64748b" />
                <YAxis tickLine={false} axisLine={false} fontSize={12} stroke="#64748b" tickFormatter={(v) => `$${v / 1000}k`} width={48} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={(v) => [money(Number(v)), 'Revenue']} contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 13 }} />
                <Bar dataKey="revenue" fill="#1570ef" radius={[6, 6, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Top lead sources</h2>
          <p className="text-xs text-slate-500">Won revenue by where the customer found you</p>
          <ul className="mt-4 space-y-3.5">
            {sources.map((s) => (
              <li key={s.src}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-slate-700">{s.src}</span>
                  <span className="tabular-nums text-slate-500">
                    {money(s.revenue)} <span className="text-slate-400">· {s.leads} leads</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-brand-500" style={{ width: `${s.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Needs attention</h2>
            <span className="text-xs text-slate-400">{attention.length} items</span>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {attention.slice(0, 9).map((a) => (
              <li key={a.key}>
                <Link to={a.to} className="flex items-start gap-3 py-2.5 text-sm text-slate-700 hover:text-brand-700">
                  <a.icon size={16} className={`mt-0.5 shrink-0 ${a.tone}`} />
                  {a.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Today’s schedule</h2>
            <Link to="/schedule" className="text-xs font-medium text-brand-600 hover:underline">
              Open calendar
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {todaysJobs.length === 0 && <li className="text-sm text-slate-400">No jobs today.</li>}
            {todaysJobs.slice(0, 9).map((j) => {
              const t = TECHNICIANS.find((t) => t.id === j.techId)
              return (
                <li key={j.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                  <span className="w-14 shrink-0 text-xs tabular-nums text-slate-500">{format(new Date(j.start!), 'h:mm a')}</span>
                  <Avatar initials={t?.initials ?? '?'} className={t?.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{j.title}</p>
                    <p className="truncate text-xs text-slate-500">{custName(j.customerId)}</p>
                  </div>
                  {j.status === 'completed' ? (
                    <span className="text-xs text-emerald-600">Done</span>
                  ) : j.status === 'in_progress' ? (
                    <span className="text-xs text-orange-600">On site</span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Recent activity</h2>
          <ul className="mt-4 space-y-4">
            {activities.slice(0, 7).map((a) => (
              <ActivityItem key={a.id} {...a} sub={<Link className="hover:underline" to={`/customers/${a.customerId}`}>{custName(a.customerId)}</Link>} />
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Kpi({ label, value, hint, delta, warn }: { label: string; value: string; hint: string; delta?: number; warn?: boolean }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        {warn && <Receipt size={13} className="text-red-500" />}
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</div>
      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
        {delta !== undefined && delta !== 0 && (
          <span className={`inline-flex items-center font-medium ${delta > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {delta > 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(delta).toFixed(0)}%
          </span>
        )}
        {hint}
      </div>
    </div>
  )
}
