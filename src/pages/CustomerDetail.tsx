import { format } from 'date-fns'
import { ArrowLeft, Mail, MapPin, MessageSquare, Pencil, Phone, Plus, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import NewLeadModal from '../components/NewLeadModal'
import { ActivityItem, Badge, Empty, Modal } from '../components/ui'
import { TECHNICIANS, useStore } from '../lib/store'
import { STAGES, type ActivityType } from '../lib/types'
import { money, quoteTotal } from '../lib/utils'

export default function CustomerDetail() {
  const { id } = useParams()
  const s = useStore()
  const c = s.customers.find((x) => x.id === id)
  const [note, setNote] = useState('')
  const [noteType, setNoteType] = useState<ActivityType>('note')
  const [edit, setEdit] = useState(false)
  const [newLead, setNewLead] = useState(false)
  if (!c) return <Empty>Customer not found.</Empty>

  const leads = s.leads.filter((l) => l.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const quotes = s.quotes.filter((q) => q.customerId === c.id)
  const jobs = s.jobs.filter((j) => j.customerId === c.id).sort((a, b) => (b.start ?? '9').localeCompare(a.start ?? '9'))
  const invoices = s.invoices.filter((i) => i.customerId === c.id)
  const activities = s.activities.filter((a) => a.customerId === c.id)
  const ltv = invoices.filter((i) => i.status === 'paid').reduce((t, i) => t + i.amount, 0)
  const owed = invoices.filter((i) => i.status === 'unpaid').reduce((t, i) => t + i.amount, 0)

  const logIt = (e: React.FormEvent) => {
    e.preventDefault()
    if (!note.trim()) return
    s.addActivity(c.id, noteType, note.trim())
    setNote('')
  }

  return (
    <>
      <Link to="/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={15} /> Customers
      </Link>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-semibold">{c.name}</h1>
                <div className="mt-1 flex gap-1.5">
                  <Badge color={c.type === 'Commercial' ? 'violet' : 'slate'}>{c.type}</Badge>
                  <Badge color="blue">via {c.source}</Badge>
                </div>
              </div>
              <button className="btn-ghost p-1.5" onClick={() => setEdit(true)} aria-label="Edit">
                <Pencil size={16} />
              </button>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2.5">
                <Phone size={15} className="text-slate-400" />
                <a href={`tel:${c.phone}`} className="hover:text-brand-700">{c.phone}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={15} className="text-slate-400" />
                <a href={`mailto:${c.email}`} className="truncate hover:text-brand-700">{c.email}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin size={15} className="text-slate-400" />
                {c.address}, {c.city}
              </li>
              {c.equipment && (
                <li className="flex items-start gap-2.5">
                  <Thermometer size={15} className="mt-0.5 text-slate-400" />
                  {c.equipment}
                </li>
              )}
            </ul>
            {c.notes && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{c.notes}</p>}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
              <Stat label="Lifetime" value={money(ltv)} />
              <Stat label="Owed" value={money(owed)} warn={owed > 0} />
              <Stat label="Jobs" value={String(jobs.filter((j) => j.status === 'completed').length)} />
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Deals</h2>
              <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setNewLead(true)}>
                <Plus size={14} /> New
              </button>
            </div>
            <ul className="space-y-2">
              {leads.map((l) => {
                const st = STAGES.find((x) => x.id === l.stage)
                const q = quotes.find((x) => x.leadId === l.id)
                return (
                  <li key={l.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-sm">
                    <div>
                      <div className="font-medium">{l.service}</div>
                      <div className="text-xs text-slate-500">
                        {format(new Date(l.createdAt), 'MMM d, yyyy')} ·{' '}
                        {q ? (
                          <Link to={`/quotes/${q.id}`} className="text-brand-600 hover:underline">
                            Quote #{q.number}
                          </Link>
                        ) : (
                          <Link to={`/quotes/new?lead=${l.id}`} className="text-brand-600 hover:underline">
                            Build quote
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium tabular-nums">{money(l.value)}</div>
                      <span className="text-xs text-slate-500">{st?.label ?? 'Lost'}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold">Timeline</h2>
          <form onSubmit={logIt} className="mt-3 flex flex-wrap gap-2">
            <select className="input w-auto" value={noteType} onChange={(e) => setNoteType(e.target.value as ActivityType)}>
              <option value="note">Note</option>
              <option value="call">Call</option>
              <option value="sms">Text</option>
              <option value="email">Email</option>
            </select>
            <input className="input min-w-48 flex-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log a call, text or note…" />
            <button className="btn-primary">
              <MessageSquare size={15} /> Log
            </button>
          </form>

          {jobs.some((j) => j.photos.length) && (
            <div className="mt-5">
              <h3 className="mb-2 text-xs font-medium text-slate-500 uppercase">Job photos</h3>
              <div className="flex flex-wrap gap-2">
                {jobs.flatMap((j) =>
                  j.photos.map((p) => (
                    <figure key={p.id} className="relative">
                      <img src={p.src} className="size-24 rounded-lg object-cover" alt={`${p.kind} photo`} />
                      <figcaption className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-[10px] text-white capitalize">{p.kind}</figcaption>
                    </figure>
                  )),
                )}
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-6 lg:grid-cols-5">
            <ul className="space-y-4 lg:col-span-3">
              {activities.map((a) => (
                <ActivityItem key={a.id} {...a} sub={format(new Date(a.at), 'MMM d, h:mm a')} />
              ))}
            </ul>
            <div className="space-y-5 lg:col-span-2">
              <div>
                <h3 className="mb-2 text-xs font-medium text-slate-500 uppercase">Jobs</h3>
                <ul className="space-y-1.5 text-sm">
                  {jobs.map((j) => (
                    <li key={j.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {j.title}
                        <span className="text-slate-400"> · {TECHNICIANS.find((t) => t.id === j.techId)?.name.split(' ')[0] ?? 'unassigned'}</span>
                      </span>
                      <span className="shrink-0 text-slate-500">{j.start ? format(new Date(j.start), 'MMM d') : 'unscheduled'}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-medium text-slate-500 uppercase">Quotes</h3>
                <ul className="space-y-1.5 text-sm">
                  {quotes.map((q) => (
                    <li key={q.id} className="flex justify-between">
                      <Link to={`/quotes/${q.id}`} className="text-brand-600 hover:underline">
                        #{q.number}
                      </Link>
                      <span className="text-slate-500 capitalize">
                        {q.status} · {money(quoteTotal(q))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-medium text-slate-500 uppercase">Invoices</h3>
                <ul className="space-y-1.5 text-sm">
                  {invoices.map((i) => (
                    <li key={i.id} className="flex justify-between">
                      <span>#{i.number}</span>
                      <span className={i.status === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                        {i.status} · {money(i.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>
      {edit && <EditCustomer id={c.id} onClose={() => setEdit(false)} />}
      <NewLeadModal open={newLead} onClose={() => setNewLead(false)} customerId={c.id} />
    </>
  )
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <div className={`font-semibold tabular-nums ${warn ? 'text-amber-600' : ''}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}

function EditCustomer({ id, onClose }: { id: string; onClose: () => void }) {
  const { customers, updateCustomer, showToast } = useStore()
  const [f, setF] = useState(customers.find((c) => c.id === id)!)
  const fields: [keyof typeof f, string][] = [
    ['name', 'Name'],
    ['phone', 'Phone'],
    ['email', 'Email'],
    ['address', 'Street address'],
    ['city', 'City'],
    ['equipment', 'Equipment on site'],
  ]
  return (
    <Modal open onClose={onClose} title="Edit customer" wide>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          updateCustomer(id, f)
          showToast('Customer saved')
          onClose()
        }}
        className="space-y-3"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(([k, label]) => (
            <div key={k}>
              <label className="label">{label}</label>
              <input className="input" value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
            </div>
          ))}
        </div>
        <div>
          <label className="label">Access notes</label>
          <textarea className="input" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  )
}
