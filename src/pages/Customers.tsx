import { format } from 'date-fns'
import { Download, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NewLeadModal from '../components/NewLeadModal'
import { Badge, PageHeader } from '../components/ui'
import { useStore } from '../lib/store'
import { downloadCsv, money } from '../lib/utils'

export default function Customers() {
  const { customers, invoices, jobs } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState<'All' | 'Residential' | 'Commercial'>('All')
  const [newOpen, setNewOpen] = useState(false)
  const nav = useNavigate()

  const rows = useMemo(() => {
    const ltv = new Map<string, number>()
    for (const i of invoices) if (i.status === 'paid') ltv.set(i.customerId, (ltv.get(i.customerId) ?? 0) + i.amount)
    const last = new Map<string, string>()
    for (const j of jobs) if (j.start && j.start > (last.get(j.customerId) ?? '')) last.set(j.customerId, j.start)
    const needle = q.toLowerCase()
    return customers
      .filter((c) => type === 'All' || c.type === type)
      .filter((c) => !needle || [c.name, c.email, c.phone, c.address, c.city].some((f) => f.toLowerCase().includes(needle)))
      .map((c) => ({ ...c, ltv: ltv.get(c.id) ?? 0, lastJob: last.get(c.id) }))
      .sort((a, b) => b.ltv - a.ltv)
  }, [customers, invoices, jobs, q, type])

  const exportCsv = () =>
    downloadCsv(
      'customers.csv',
      rows.map((r) => ({ Name: r.name, Type: r.type, Phone: r.phone, Email: r.email, Address: r.address, City: r.city, Source: r.source, Equipment: r.equipment, 'Lifetime value': Math.round(r.ltv) })),
    )

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${customers.length} customers · sorted by lifetime value`}
        actions={
          <>
            <button className="btn-secondary" onClick={exportCsv}>
              <Download size={16} /> Export CSV
            </button>
            <button className="btn-primary" onClick={() => setNewOpen(true)}>
              <Plus size={16} /> New lead
            </button>
          </>
        }
      />
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
          <div className="relative min-w-60 flex-1">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search name, phone, email, address…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm">
            {(['All', 'Residential', 'Commercial'] as const).map((t) => (
              <button key={t} onClick={() => setType(t)} className={`rounded-md px-3 py-1 ${type === t ? 'bg-white font-medium shadow-sm' : 'text-slate-500'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Contact</th>
                <th className="hidden px-4 py-2.5 md:table-cell">Address</th>
                <th className="hidden px-4 py-2.5 lg:table-cell">Source</th>
                <th className="hidden px-4 py-2.5 md:table-cell">Last visit</th>
                <th className="px-4 py-2.5 text-right">Lifetime value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((c) => (
                <tr key={c.id} onClick={() => nav(`/customers/${c.id}`)} className="cursor-pointer hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="mt-0.5">
                      <Badge color={c.type === 'Commercial' ? 'violet' : 'slate'}>{c.type}</Badge>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{c.phone}</div>
                    <div className="text-xs text-slate-400">{c.email}</div>
                  </td>
                  <td className="hidden px-4 py-3 text-slate-600 md:table-cell">
                    {c.address}, {c.city}
                  </td>
                  <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">{c.source}</td>
                  <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{c.lastJob ? format(new Date(c.lastJob), 'MMM d, yyyy') : '—'}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{money(c.ltv)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <NewLeadModal open={newOpen} onClose={() => setNewOpen(false)} />
    </>
  )
}
