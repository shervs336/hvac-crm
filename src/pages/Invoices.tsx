import clsx from 'clsx'
import { differenceInDays, format } from 'date-fns'
import { CheckCircle2, Download } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, PageHeader } from '../components/ui'
import { useStore } from '../lib/store'
import { downloadCsv, money } from '../lib/utils'

const FILTERS = ['unpaid', 'overdue', 'paid', 'all'] as const

export default function Invoices() {
  const { invoices, customers, jobs, markInvoicePaid, showToast } = useStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('unpaid')
  const today = new Date()
  const name = (id: string) => customers.find((c) => c.id === id)?.name ?? ''
  const isOverdue = (i: (typeof invoices)[number]) => i.status === 'unpaid' && new Date(i.dueAt) < today

  const list = invoices
    .filter((i) => (filter === 'all' ? true : filter === 'overdue' ? isOverdue(i) : i.status === filter))
    .sort((a, b) => b.number - a.number)
  const unpaid = invoices.filter((i) => i.status === 'unpaid')
  const overdue = unpaid.filter(isOverdue)
  const paid30 = invoices.filter((i) => i.paidAt && differenceInDays(today, new Date(i.paidAt)) <= 30)

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle="Invoices are created automatically when a technician completes a job."
        actions={
          <button
            className="btn-secondary"
            onClick={() =>
              downloadCsv(
                'invoices.csv',
                list.map((i) => ({ Invoice: i.number, Customer: name(i.customerId), Amount: i.amount, Status: i.status, Issued: i.issuedAt.slice(0, 10), Due: i.dueAt.slice(0, 10), Paid: i.paidAt?.slice(0, 10) ?? '' })),
              )
            }
          >
            <Download size={16} /> Export CSV
          </button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Summary label="Outstanding" value={money(unpaid.reduce((s, i) => s + i.amount, 0))} sub={`${unpaid.length} invoices`} />
        <Summary label="Overdue" value={money(overdue.reduce((s, i) => s + i.amount, 0))} sub={`${overdue.length} invoices`} warn={overdue.length > 0} />
        <Summary label="Collected (30 days)" value={money(paid30.reduce((s, i) => s + i.amount, 0))} sub={`${paid30.length} payments`} />
      </div>
      <div className="card overflow-hidden">
        <div className="flex gap-1 border-b border-slate-200 p-2">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={clsx('rounded-md px-3 py-1.5 text-sm capitalize', filter === f ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100')}>
              {f}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="hidden px-4 py-2.5 md:table-cell">Job</th>
                <th className="hidden px-4 py-2.5 sm:table-cell">Issued</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.slice(0, 200).map((i) => {
                const od = isOverdue(i)
                return (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">{i.number}</td>
                    <td className="px-4 py-3">
                      <Link to={`/customers/${i.customerId}`} className="hover:text-brand-700 hover:underline">
                        {name(i.customerId)}
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{jobs.find((j) => j.id === i.jobId)?.title}</td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{format(new Date(i.issuedAt), 'MMM d, yyyy')}</td>
                    <td className="px-4 py-3">
                      {i.status === 'paid' ? (
                        <Badge color="green">paid {format(new Date(i.paidAt!), 'MMM d')}</Badge>
                      ) : od ? (
                        <Badge color="red">{differenceInDays(today, new Date(i.dueAt))}d overdue</Badge>
                      ) : (
                        <Badge color="amber">due {format(new Date(i.dueAt), 'MMM d')}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">{money(i.amount, true)}</td>
                    <td className="px-4 py-3 text-right">
                      {i.status === 'unpaid' && (
                        <button
                          className="btn-ghost px-2 py-1 text-xs text-emerald-700"
                          onClick={() => {
                            markInvoicePaid(i.id)
                            showToast(`Invoice #${i.number} marked paid`)
                          }}
                        >
                          <CheckCircle2 size={14} /> Mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {list.length === 0 && <p className="p-8 text-center text-sm text-slate-400">Nothing here.</p>}
        </div>
      </div>
    </>
  )
}

function Summary({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className={clsx('card p-4', warn && 'border-red-200 bg-red-50/40')}>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={clsx('mt-1 text-2xl font-semibold tabular-nums', warn && 'text-red-700')}>{value}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </div>
  )
}
