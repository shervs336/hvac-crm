import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addDays, differenceInDays, startOfDay } from 'date-fns'
import type { Activity, ActivityType, Automation, Customer, Invoice, Job, Lead, LeadSource, Quote, Stage } from './types'
import { buildSeed, DEFAULT_AUTOMATIONS, serviceHours, TECHNICIANS, type SeedData } from './seed'
import { money, quoteTotal, uid } from './utils'

interface State extends SeedData {
  automations: Automation[]
  toast: string | null

  showToast: (msg: string) => void
  resetDemo: () => void

  addActivity: (customerId: string, type: ActivityType, text: string) => void
  addCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => Customer
  updateCustomer: (id: string, patch: Partial<Customer>) => void
  addLead: (input: { customerId: string; service: string; source: LeadSource; value: number; note?: string }) => Lead
  moveLead: (leadId: string, stage: Stage) => void

  saveQuote: (q: Quote) => void
  sendQuote: (id: string) => void
  acceptQuote: (id: string, signedBy: string) => void
  declineQuote: (id: string) => void

  scheduleJob: (jobId: string, techId: string, start: string) => void
  unscheduleJob: (jobId: string) => void
  startJob: (jobId: string) => void
  addPhoto: (jobId: string, kind: 'before' | 'after', src: string) => void
  removePhoto: (jobId: string, photoId: string) => void
  completeJob: (jobId: string, notes: string) => void

  markInvoicePaid: (id: string) => void
  toggleAutomation: (id: string) => void
  runAutomations: () => number
}

const now = () => new Date().toISOString()
const techName = (id: string | null) => TECHNICIANS.find((t) => t.id === id)?.name ?? 'Unassigned'

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const log = (customerId: string, type: ActivityType, text: string): Activity => ({ id: uid(), customerId, type, text, at: now() })
      const touchLead = (leads: Lead[], leadId: string, stage: Stage) =>
        leads.map((l) => (l.id === leadId ? { ...l, stage, updatedAt: now() } : l))

      return {
        ...buildSeed(),
        automations: DEFAULT_AUTOMATIONS,
        toast: null,

        showToast: (msg) => {
          set({ toast: msg })
          window.setTimeout(() => get().toast === msg && set({ toast: null }), 3200)
        },
        resetDemo: () => set({ ...buildSeed(), automations: DEFAULT_AUTOMATIONS }),

        addActivity: (customerId, type, text) => set((s) => ({ activities: [log(customerId, type, text), ...s.activities] })),

        addCustomer: (c) => {
          const customer: Customer = { ...c, id: uid(), createdAt: now() }
          set((s) => ({ customers: [customer, ...s.customers] }))
          return customer
        },
        updateCustomer: (id, patch) => set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

        addLead: ({ customerId, service, source, value, note }) => {
          const customer = get().customers.find((c) => c.id === customerId)!
          const lead: Lead = {
            id: uid(),
            customerId,
            service,
            title: `${service} — ${customer.name.split(' ').slice(-1)[0]}`,
            stage: 'new',
            value,
            source,
            createdAt: now(),
            updatedAt: now(),
          }
          const acts = [log(customerId, 'call', `New inquiry via ${source}: ${service.toLowerCase()}`)]
          if (note) acts.unshift(log(customerId, 'note', note))
          set((s) => ({ leads: [lead, ...s.leads], activities: [...acts, ...s.activities] }))
          return lead
        },

        moveLead: (leadId, stage) => {
          const lead = get().leads.find((l) => l.id === leadId)
          if (!lead || lead.stage === stage) return
          set((s) => ({
            leads: touchLead(s.leads, leadId, stage),
            activities: [log(lead.customerId, 'note', `Deal moved to “${stage}”`), ...s.activities],
          }))
        },

        saveQuote: (q) =>
          set((s) => {
            const exists = s.quotes.some((x) => x.id === q.id)
            const value = quoteTotal(q)
            return {
              quotes: exists ? s.quotes.map((x) => (x.id === q.id ? q : x)) : [q, ...s.quotes],
              nextQuoteNumber: exists ? s.nextQuoteNumber : Math.max(s.nextQuoteNumber, q.number + 1),
              leads: s.leads.map((l) => (l.id === q.leadId ? { ...l, value } : l)),
            }
          }),

        sendQuote: (id) => {
          const q = get().quotes.find((x) => x.id === id)!
          set((s) => ({
            quotes: s.quotes.map((x) => (x.id === id ? { ...x, status: 'sent', sentAt: now(), expiresAt: addDays(new Date(), 14).toISOString() } : x)),
            leads: touchLead(s.leads, q.leadId, 'quoted'),
            activities: [log(q.customerId, 'quote', `Quote #${q.number} emailed (${money(quoteTotal(q))}) with online accept link`), ...s.activities],
          }))
        },

        acceptQuote: (id, signedBy) => {
          const q = get().quotes.find((x) => x.id === id)!
          const lead = get().leads.find((l) => l.id === q.leadId)!
          const job: Job = {
            id: uid(),
            leadId: q.leadId,
            customerId: q.customerId,
            title: lead.service,
            techId: null,
            start: null,
            hours: serviceHours(lead.service),
            status: 'scheduled',
            amount: quoteTotal(q),
            notes: '',
            photos: [],
          }
          set((s) => ({
            quotes: s.quotes.map((x) => (x.id === id ? { ...x, status: 'accepted', acceptedAt: now(), signedBy } : x)),
            leads: touchLead(s.leads, q.leadId, 'booked'),
            jobs: [...s.jobs.filter((j) => j.leadId !== q.leadId), job],
            activities: [log(q.customerId, 'quote', `Quote #${q.number} accepted & signed online by ${signedBy}`), ...s.activities],
          }))
        },

        declineQuote: (id) => {
          const q = get().quotes.find((x) => x.id === id)!
          set((s) => ({
            quotes: s.quotes.map((x) => (x.id === id ? { ...x, status: 'declined' } : x)),
            leads: touchLead(s.leads, q.leadId, 'lost'),
            activities: [log(q.customerId, 'quote', `Quote #${q.number} declined`), ...s.activities],
          }))
        },

        scheduleJob: (jobId, techId, start) => {
          const job = get().jobs.find((j) => j.id === jobId)!
          const when = new Date(start).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
          set((s) => ({
            jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, techId, start } : j)),
            activities: [log(job.customerId, 'job', `${job.title} scheduled ${when} with ${techName(techId)}`), ...s.activities],
          }))
        },
        unscheduleJob: (jobId) => set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, techId: null, start: null } : j)) })),

        startJob: (jobId) => {
          const job = get().jobs.find((j) => j.id === jobId)!
          const on = get().automations.find((a) => a.id === 'on-the-way')?.enabled
          const acts = [log(job.customerId, 'job', `${techName(job.techId)} started the job`)]
          if (on) acts.unshift(log(job.customerId, 'automation', `Text sent: “${techName(job.techId).split(' ')[0]} from Summit Air is on the way!”`))
          set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, status: 'in_progress' } : j)), activities: [...acts, ...s.activities] }))
        },
        addPhoto: (jobId, kind, src) =>
          set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, photos: [...j.photos, { id: uid(), kind, src }] } : j)) })),
        removePhoto: (jobId, photoId) =>
          set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, photos: j.photos.filter((p) => p.id !== photoId) } : j)) })),

        completeJob: (jobId, notes) => {
          const s = get()
          const job = s.jobs.find((j) => j.id === jobId)!
          const inv: Invoice = {
            id: uid(),
            number: s.nextInvoiceNumber,
            leadId: job.leadId,
            customerId: job.customerId,
            jobId,
            amount: job.amount,
            status: 'unpaid',
            issuedAt: now(),
            dueAt: addDays(new Date(), 14).toISOString(),
          }
          set((st) => ({
            jobs: st.jobs.map((j) => (j.id === jobId ? { ...j, status: 'completed', notes, completedAt: now() } : j)),
            invoices: [inv, ...st.invoices.filter((i) => i.jobId !== jobId)],
            nextInvoiceNumber: st.nextInvoiceNumber + 1,
            leads: touchLead(st.leads, job.leadId, 'done'),
            activities: [
              log(job.customerId, 'invoice', `Invoice #${inv.number} emailed automatically (${money(inv.amount)})`),
              log(job.customerId, 'job', `Job completed by ${techName(job.techId)}${job.photos.length ? ` · ${job.photos.length} photo(s)` : ''}`),
              ...st.activities,
            ],
          }))
        },

        markInvoicePaid: (id) => {
          const inv = get().invoices.find((i) => i.id === id)!
          const acts = [log(inv.customerId, 'payment', `Payment received for invoice #${inv.number} (${money(inv.amount)})`)]
          if (get().automations.find((a) => a.id === 'review-request')?.enabled)
            acts.unshift(log(inv.customerId, 'automation', 'Google review request scheduled for tomorrow'))
          set((s) => ({
            invoices: s.invoices.map((i) => (i.id === id ? { ...i, status: 'paid', paidAt: now() } : i)),
            leads: touchLead(s.leads, inv.leadId, 'paid'),
            activities: [...acts, ...s.activities],
          }))
        },

        toggleAutomation: (id) => set((s) => ({ automations: s.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) })),

        runAutomations: () => {
          const s = get()
          const on = (id: string) => s.automations.find((a) => a.id === id)?.enabled
          const today = startOfDay(new Date())
          const acts: Activity[] = []
          const already = (customerId: string, text: string) =>
            s.activities.some((a) => a.customerId === customerId && a.type === 'automation' && a.text === text)
          const push = (customerId: string, text: string) => {
            if (!already(customerId, text)) acts.push(log(customerId, 'automation', text))
          }

          if (on('quote-expiry'))
            for (const q of s.quotes)
              if (q.status === 'sent') {
                const days = differenceInDays(new Date(q.expiresAt), today)
                if (days >= 0 && days <= 2) push(q.customerId, `Email sent: quote #${q.number} expires in ${days} day(s)`)
              }
          if (on('job-reminder'))
            for (const j of s.jobs)
              if (j.status === 'scheduled' && j.start && differenceInDays(startOfDay(new Date(j.start)), today) === 1)
                push(j.customerId, `Text sent: reminder for tomorrow’s ${j.title} visit with ${techName(j.techId).split(' ')[0]}`)
          if (on('invoice-overdue'))
            for (const i of s.invoices)
              if (i.status === 'unpaid' && new Date(i.dueAt) < today) push(i.customerId, `Email sent: invoice #${i.number} is overdue — payment link included`)
          if (on('tuneup-recall')) {
            const lastVisit = new Map<string, number>()
            for (const j of s.jobs) if (j.completedAt) lastVisit.set(j.customerId, Math.max(lastVisit.get(j.customerId) ?? 0, new Date(j.completedAt).getTime()))
            for (const c of s.customers) {
              const lv = lastVisit.get(c.id)
              if (lv && differenceInDays(today, new Date(lv)) > 150) push(c.id, 'Email sent: seasonal tune-up invitation')
            }
          }
          set({ activities: [...acts, ...s.activities] })
          return acts.length
        },
      }
    },
    {
      name: 'summit-air-crm-v1',
      partialize: (s) => {
        const { toast: _t, ...rest } = s
        return rest
      },
    },
  ),
)

export const useTech = (id: string | null) => TECHNICIANS.find((t) => t.id === id)
export { TECHNICIANS }
