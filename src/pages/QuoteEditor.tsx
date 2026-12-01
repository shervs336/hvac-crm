import { addDays } from 'date-fns'
import { ArrowLeft, Copy, ExternalLink, Plus, Printer, Send, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import QuoteDocument from '../components/QuoteDocument'
import { Badge, Empty } from '../components/ui'
import { CATALOG } from '../lib/seed'
import { useStore } from '../lib/store'
import type { Quote } from '../lib/types'
import { money, quoteTotal, uid } from '../lib/utils'
import { QUOTE_BADGE } from './Quotes'

/** Remount the editor whenever the quote (or lead) changes so local draft state never goes stale. */
export default function QuoteEditorRoute() {
  const { id } = useParams()
  const [params] = useSearchParams()
  return <QuoteEditor key={id ?? `new-${params.get('lead')}`} />
}

function QuoteEditor() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const s = useStore()
  const nav = useNavigate()

  const existing = id ? s.quotes.find((q) => q.id === id) : undefined
  const leadId = existing?.leadId ?? params.get('lead') ?? ''
  const lead = s.leads.find((l) => l.id === leadId)
  const leadQuote = !existing ? s.quotes.find((q) => q.leadId === leadId) : undefined

  const [draft, setDraft] = useState<Quote | null>(() => {
    if (existing) return existing.status === 'draft' ? existing : null
    if (!lead || leadQuote) return null
    const cat = CATALOG.find((c) => c.service === lead.service)
    return {
      id: uid(),
      number: s.nextQuoteNumber,
      leadId: lead.id,
      customerId: lead.customerId,
      items: (cat?.items ?? []).map((i) => ({ id: uid(), description: i.description, qty: i.qty ?? 1, price: i.price })),
      taxRate: 8.25,
      notes: 'Price includes labor and a 1-year labor warranty. Manufacturer parts warranty applies.',
      status: 'draft',
      createdAt: new Date().toISOString(),
      expiresAt: addDays(new Date(), 14).toISOString(),
    }
  })

  if (leadQuote) return <Navigate to={`/quotes/${leadQuote.id}`} replace />
  if (!lead) return <Empty>Quote not found.</Empty>
  const customer = s.customers.find((c) => c.id === lead.customerId)!

  // Read-only view for quotes that have been sent
  if (!draft) {
    const q = existing!
    const publicUrl = `${window.location.origin}/q/${q.id}`
    return (
      <div className="mx-auto max-w-4xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link to="/quotes" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft size={15} /> Quotes
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={QUOTE_BADGE[q.status]}>{q.status}</Badge>
            <button className="btn-secondary" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(publicUrl)
                s.showToast('Customer link copied')
              }}
            >
              <Copy size={15} /> Copy link
            </button>
            <a className="btn-secondary" href={`/q/${q.id}`} target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> Customer view
            </a>
            {q.status === 'sent' && (
              <button
                className="btn-ghost text-red-600"
                onClick={() => {
                  s.declineQuote(q.id)
                  s.showToast('Quote marked declined')
                }}
              >
                <X size={15} /> Mark declined
              </button>
            )}
          </div>
        </div>
        <QuoteDocument quote={q} customer={customer} title={lead.service} />
      </div>
    )
  }

  const setItem = (itemId: string, patch: Partial<Quote['items'][number]>) =>
    setDraft({ ...draft, items: draft.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) })
  const addFromCatalog = (desc: string) => {
    const item = CATALOG.flatMap((c) => c.items).find((i) => i.description === desc)
    if (item) setDraft({ ...draft, items: [...draft.items, { id: uid(), description: item.description, qty: item.qty ?? 1, price: item.price }] })
  }

  const save = () => {
    s.saveQuote(draft)
    s.showToast('Draft saved')
    nav(`/quotes/${draft.id}`, { replace: true })
  }
  const send = () => {
    s.saveQuote(draft)
    s.sendQuote(draft.id)
    s.showToast(`Quote #${draft.number} emailed to ${customer.email}`)
    setDraft(null)
    nav(`/quotes/${draft.id}`, { replace: true })
  }

  return (
    <>
      <Link to="/pipeline" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={15} /> Pipeline
      </Link>
      <div className="grid gap-6 2xl:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold">Quote #{draft.number}</h1>
              <p className="text-sm text-slate-500">
                {customer.name} · {lead.service}
              </p>
            </div>
            <Badge>draft</Badge>
          </div>

          <div className="mt-5 space-y-2">
            <div className="hidden grid-cols-[1fr_64px_100px_90px_32px] gap-2 text-xs font-medium text-slate-500 sm:grid">
              <span>Description</span>
              <span>Qty</span>
              <span>Price</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            {draft.items.map((i) => (
              <div key={i.id} className="grid grid-cols-[1fr_64px_100px_32px] items-center gap-2 sm:grid-cols-[1fr_64px_100px_90px_32px]">
                <input className="input" value={i.description} onChange={(e) => setItem(i.id, { description: e.target.value })} />
                <input className="input" type="number" min={0} value={i.qty} onChange={(e) => setItem(i.id, { qty: Number(e.target.value) })} />
                <input className="input" type="number" min={0} value={i.price} onChange={(e) => setItem(i.id, { price: Number(e.target.value) })} />
                <span className="hidden text-right text-sm font-medium tabular-nums sm:block">{money(i.qty * i.price)}</span>
                <button className="btn-ghost p-1.5 text-slate-400 hover:text-red-600" onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== i.id) })} aria-label="Remove line">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <button className="btn-ghost text-brand-700" onClick={() => setDraft({ ...draft, items: [...draft.items, { id: uid(), description: '', qty: 1, price: 0 }] })}>
                <Plus size={15} /> Custom line
              </button>
              <select className="input w-auto" value="" onChange={(e) => addFromCatalog(e.target.value)}>
                <option value="">+ Add from price book…</option>
                {CATALOG.map((c) => (
                  <optgroup key={c.service} label={c.service}>
                    {c.items.map((i) => (
                      <option key={i.description} value={i.description}>
                        {i.description} — {money(i.price)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-[140px_1fr]">
            <div>
              <label className="label">Tax rate %</label>
              <input className="input" type="number" step="0.01" value={draft.taxRate} onChange={(e) => setDraft({ ...draft, taxRate: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Terms & notes</label>
              <textarea className="input" rows={2} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <div className="text-xs text-slate-500">Total incl. tax</div>
              <div className="text-2xl font-semibold tabular-nums">{money(quoteTotal(draft), true)}</div>
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={save}>
                Save draft
              </button>
              <button className="btn-primary" onClick={send} disabled={!draft.items.length}>
                <Send size={15} /> Send to customer
              </button>
            </div>
          </div>
        </section>
        <div>
          <p className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">Live preview</p>
          <QuoteDocument quote={draft} customer={customer} title={lead.service} />
        </div>
      </div>
    </>
  )
}
