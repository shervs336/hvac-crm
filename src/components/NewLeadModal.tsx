import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATALOG } from '../lib/seed'
import { useStore } from '../lib/store'
import { LEAD_SOURCES, type LeadSource } from '../lib/types'
import { Modal } from './ui'

export default function NewLeadModal({ open, onClose, customerId }: { open: boolean; onClose: () => void; customerId?: string }) {
  const { customers, addCustomer, addLead, showToast } = useStore()
  const nav = useNavigate()
  const [mode, setMode] = useState<'existing' | 'new'>(customerId ? 'existing' : 'new')
  const [existing, setExisting] = useState(customerId ?? '')
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', city: 'Cedar Park', type: 'Residential' as 'Residential' | 'Commercial' })
  const [service, setService] = useState(CATALOG[2].service)
  const [source, setSource] = useState<LeadSource>('Google')
  const [note, setNote] = useState('')

  const estimate = CATALOG.find((c) => c.service === service)!.items.reduce((s, i) => s + i.price * (i.qty ?? 1), 0)

  const submit = (e: React.FormEvent, thenQuote: boolean) => {
    e.preventDefault()
    let cid = existing
    if (mode === 'new') {
      if (!form.name.trim()) return
      cid = addCustomer({ ...form, source, equipment: '', notes: '' }).id
    }
    if (!cid) return
    const lead = addLead({ customerId: cid, service, source, value: estimate, note: note.trim() || undefined })
    showToast('Lead added to pipeline')
    onClose()
    if (thenQuote) nav(`/quotes/new?lead=${lead.id}`)
  }

  return (
    <Modal open={open} onClose={onClose} title="New lead" wide>
      <form onSubmit={(e) => submit(e, false)} className="space-y-4">
        {!customerId && (
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm">
            {(['new', 'existing'] as const).map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1 ${mode === m ? 'bg-white font-medium shadow-sm' : 'text-slate-500'}`}
              >
                {m === 'new' ? 'New customer' : 'Existing customer'}
              </button>
            ))}
          </div>
        )}

        {mode === 'existing' ? (
          <div>
            <label className="label">Customer</label>
            <select className="input" value={existing} onChange={(e) => setExisting(e.target.value)} required disabled={!!customerId}>
              <option value="">Select a customer…</option>
              {[...customers].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.address}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} type="email" />
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'Residential' })}>
                <option>Residential</option>
                <option>Commercial</option>
              </select>
            </div>
            <Field label="Street address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
            <Field label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Service requested</label>
            <select className="input" value={service} onChange={(e) => setService(e.target.value)}>
              {CATALOG.map((c) => (
                <option key={c.service}>{c.service}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Lead source</label>
            <select className="input" value={source} onChange={(e) => setSource(e.target.value as LeadSource)}>
              {LEAD_SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Notes from the call</label>
          <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. AC blowing warm air since yesterday, upstairs unit" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={(e) => submit(e, false)}>
            Add lead
          </button>
          <button type="button" className="btn-primary" onClick={(e) => submit(e, true)}>
            Add & build quote
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Field({ label, value, onChange, type = 'text', required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} />
    </div>
  )
}
