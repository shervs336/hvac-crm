import { format } from 'date-fns'
import { Snowflake } from 'lucide-react'
import type { Customer, Quote } from '../lib/types'
import { COMPANY, money, quoteSubtotal, quoteTotal } from '../lib/utils'

export default function QuoteDocument({ quote, customer, title }: { quote: Quote; customer: Customer; title: string }) {
  const sub = quoteSubtotal(quote)
  const tax = (sub * quote.taxRate) / 100
  return (
    <div className="print-area card overflow-hidden bg-white">
      <div className="h-1.5 bg-gradient-to-r from-brand-600 to-heat-500" />
      <div className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-heat-500 text-white">
              <Snowflake size={22} />
            </span>
            <div>
              <div className="text-lg font-semibold">{COMPANY.name}</div>
              <div className="text-xs text-slate-500">
                {COMPANY.address} · {COMPANY.phone} · {COMPANY.license}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-medium tracking-wider text-slate-400 uppercase">Estimate</div>
            <div className="text-2xl font-semibold">#{quote.number}</div>
            <div className="text-xs text-slate-500">
              {format(new Date(quote.sentAt ?? quote.createdAt), 'MMM d, yyyy')} · valid until {format(new Date(quote.expiresAt), 'MMM d, yyyy')}
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <div className="text-xs font-medium tracking-wider text-slate-400 uppercase">Prepared for</div>
            <div className="mt-1 font-medium">{customer.name}</div>
            <div className="text-sm text-slate-600">
              {customer.address}, {customer.city}
            </div>
            <div className="text-sm text-slate-600">{customer.email}</div>
          </div>
          <div>
            <div className="text-xs font-medium tracking-wider text-slate-400 uppercase">Project</div>
            <div className="mt-1 font-medium">{title}</div>
          </div>
        </div>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th className="py-2 font-medium">Description</th>
              <th className="w-16 py-2 text-right font-medium">Qty</th>
              <th className="w-28 py-2 text-right font-medium">Price</th>
              <th className="w-28 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {quote.items.map((i) => (
              <tr key={i.id}>
                <td className="py-3">{i.description}</td>
                <td className="py-3 text-right tabular-nums">{i.qty}</td>
                <td className="py-3 text-right tabular-nums">{money(i.price, true)}</td>
                <td className="py-3 text-right font-medium tabular-nums">{money(i.qty * i.price, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 ml-auto w-64 space-y-1.5 text-sm">
          <Row label="Subtotal" value={money(sub, true)} />
          <Row label={`Tax (${quote.taxRate}%)`} value={money(tax, true)} />
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{money(quoteTotal(quote), true)}</span>
          </div>
        </div>
        {quote.notes && <p className="mt-8 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{quote.notes}</p>}
        {quote.status === 'accepted' && (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Accepted and signed by <span className="font-semibold italic">{quote.signedBy}</span> on{' '}
            {format(new Date(quote.acceptedAt!), 'MMM d, yyyy h:mm a')}
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-slate-600">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}
