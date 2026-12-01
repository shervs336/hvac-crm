import clsx from 'clsx'
import { differenceInDays, format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NewLeadModal from '../components/NewLeadModal'
import { Badge, PageHeader } from '../components/ui'
import { useStore } from '../lib/store'
import type { Quote } from '../lib/types'
import { money, quoteTotal } from '../lib/utils'

const FILTERS = ['open', 'draft', 'accepted', 'declined', 'all'] as const
export const QUOTE_BADGE: Record<Quote['status'], 'slate' | 'amber' | 'green' | 'red'> = { draft: 'slate', sent: 'amber', accepted: 'green', declined: 'red' }

export default function Quotes() {
  const { quotes, customers, leads } = useStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('open')
  const [newOpen, setNewOpen] = useState(false)
  const nav = useNavigate()
  const name = (id: string) => customers.find((c) => c.id === id)?.name ?? ''

  const list = quotes
    .filter((q) => (filter === 'all' ? true : filter === 'open' ? q.status === 'sent' : q.status === filter))
    .sort((a, b) => b.number - a.number)
  const openValue = quotes.filter((q) => q.status === 'sent').reduce((s, q) => s + quoteTotal(q), 0)

  return (
    <>
      <PageHeader
        title="Quotes"
        subtitle={`${money(openValue)} awaiting customer decision`}
        actions={
          <button className="btn-primary" onClick={() => setNewOpen(true)}>
            <Plus size={16} /> New quote
          </button>
        }
      />
      <div className="card overflow-hidden">
        <div className="flex gap-1 border-b border-slate-200 p-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx('rounded-md px-3 py-1.5 text-sm capitalize', filter === f ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100')}
            >
              {f === 'open' ? 'Awaiting response' : f}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="hidden px-4 py-2.5 md:table-cell">Service</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="hidden px-4 py-2.5 sm:table-cell">Sent</th>
                <th className="hidden px-4 py-2.5 sm:table-cell">Expires</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((q) => {
                const days = differenceInDays(new Date(q.expiresAt), new Date())
                return (
                  <tr key={q.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(`/quotes/${q.id}`)}>
                    <td className="px-4 py-3 font-medium">{q.number}</td>
                    <td className="px-4 py-3">{name(q.customerId)}</td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{leads.find((l) => l.id === q.leadId)?.service}</td>
                    <td className="px-4 py-3">
                      <Badge color={QUOTE_BADGE[q.status]}>{q.status}</Badge>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{q.sentAt ? format(new Date(q.sentAt), 'MMM d') : '—'}</td>
                    <td className={clsx('hidden px-4 py-3 sm:table-cell', q.status === 'sent' && days <= 2 ? 'font-medium text-red-600' : 'text-slate-600')}>
                      {q.status === 'sent' ? (days < 0 ? 'expired' : days === 0 ? 'today' : `in ${days}d`) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">{money(quoteTotal(q))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {list.length === 0 && <p className="p-8 text-center text-sm text-slate-400">No quotes here.</p>}
        </div>
      </div>
      <NewLeadModal open={newOpen} onClose={() => setNewOpen(false)} />
    </>
  )
}
