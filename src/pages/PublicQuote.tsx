import { CheckCircle2, Printer } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import QuoteDocument from '../components/QuoteDocument'
import { useStore } from '../lib/store'
import { COMPANY, money, quoteTotal } from '../lib/utils'

/** What the homeowner sees when they open the emailed quote link. */
export default function PublicQuote() {
  const { id } = useParams()
  const { quotes, customers, leads, acceptQuote } = useStore()
  const q = quotes.find((x) => x.id === id)
  const [sig, setSig] = useState('')
  const [agree, setAgree] = useState(false)

  if (!q) return <div className="p-10 text-center text-slate-500">This quote link is no longer valid.</div>
  const customer = customers.find((c) => c.id === q.customerId)!
  const lead = leads.find((l) => l.id === q.leadId)!
  const expired = q.status === 'sent' && new Date(q.expiresAt) < new Date()

  return (
    <div className="min-h-full bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="no-print flex items-center justify-between text-sm text-slate-500">
          <span>
            Estimate from <span className="font-medium text-slate-700">{COMPANY.name}</span>
          </span>
          <button className="btn-ghost" onClick={() => window.print()}>
            <Printer size={15} /> Download PDF
          </button>
        </div>
        <QuoteDocument quote={q} customer={customer} title={lead.service} />

        <div className="no-print card p-6">
          {q.status === 'accepted' ? (
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle2 size={28} />
              <div>
                <div className="font-semibold">Thanks, you’re all set!</div>
                <div className="text-sm text-slate-600">We’ll call you within one business day to confirm your appointment time.</div>
              </div>
            </div>
          ) : q.status === 'declined' ? (
            <p className="text-sm text-slate-600">This estimate was declined. Call us at {COMPANY.phone} if you’d like to revisit it.</p>
          ) : expired ? (
            <p className="text-sm text-slate-600">This estimate has expired. Call us at {COMPANY.phone} for an updated price.</p>
          ) : q.status === 'draft' ? (
            <p className="text-sm text-slate-600">This estimate hasn’t been sent yet.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (sig.trim() && agree) acceptQuote(q.id, sig.trim())
              }}
              className="space-y-4"
            >
              <h2 className="text-lg font-semibold">Approve this estimate</h2>
              <div>
                <label className="label">Type your full name to sign</label>
                <input className="input text-lg italic" value={sig} onChange={(e) => setSig(e.target.value)} placeholder={customer.name} />
              </div>
              <label className="flex items-start gap-2 text-sm text-slate-600">
                <input type="checkbox" className="mt-0.5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                I approve the work and total of {money(quoteTotal(q), true)} described above.
              </label>
              <button className="btn-primary w-full py-3 text-base" disabled={!sig.trim() || !agree}>
                Accept & sign estimate
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
