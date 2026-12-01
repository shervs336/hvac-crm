import { addDays, addHours, setHours, startOfDay, startOfMonth, subMonths, addMinutes } from 'date-fns'
import type {
  Activity,
  Automation,
  CatalogItem,
  Customer,
  Invoice,
  Job,
  Lead,
  LeadSource,
  LineItem,
  Quote,
  Stage,
  Technician,
} from './types'
import { quoteTotal } from './utils'

export const TECHNICIANS: Technician[] = [
  { id: 't1', name: 'Marcus Reed', initials: 'MR', color: 'bg-sky-500', hex: '#0ea5e9', phone: '(555) 010-1101', skills: 'Installs · Heat pumps' },
  { id: 't2', name: 'Elena Torres', initials: 'ET', color: 'bg-orange-500', hex: '#f97316', phone: '(555) 010-1102', skills: 'Furnaces · Diagnostics' },
  { id: 't3', name: 'Dev Patel', initials: 'DP', color: 'bg-emerald-500', hex: '#10b981', phone: '(555) 010-1103', skills: 'Commercial · RTUs' },
  { id: 't4', name: 'Jordan Blake', initials: 'JB', color: 'bg-violet-500', hex: '#8b5cf6', phone: '(555) 010-1104', skills: 'Maintenance · Ductless' },
]

export const CATALOG: CatalogItem[] = [
  { service: 'AC Tune-Up', items: [{ description: '21-point AC tune-up & safety inspection', price: 129 }] },
  { service: 'Furnace Tune-Up', items: [{ description: 'Furnace tune-up, burner clean & CO test', price: 119 }] },
  {
    service: 'AC Repair',
    items: [
      { description: 'Diagnostic visit', price: 89 },
      { description: 'Capacitor replacement (45/5 MFD)', price: 245 },
      { description: 'Contactor replacement', price: 195 },
    ],
  },
  {
    service: 'Furnace Repair',
    items: [
      { description: 'Diagnostic visit', price: 89 },
      { description: 'Igniter replacement', price: 285 },
      { description: 'Flame sensor clean & test', price: 95 },
    ],
  },
  {
    service: 'Heat Pump Install',
    items: [
      { description: '3-ton 18 SEER2 heat pump system', price: 8400 },
      { description: 'Air handler w/ variable-speed blower', price: 2100 },
      { description: 'Line set, pad, electrical & permit', price: 950 },
      { description: 'Smart thermostat', price: 289 },
    ],
  },
  {
    service: 'AC Replacement',
    items: [
      { description: '3-ton 16 SEER2 condenser + matched coil', price: 5900 },
      { description: 'Refrigerant line flush & charge', price: 450 },
      { description: 'Haul-away of old equipment', price: 150 },
    ],
  },
  {
    service: 'Furnace Replacement',
    items: [
      { description: '96% AFUE 80k BTU gas furnace', price: 3900 },
      { description: 'Venting & gas line modifications', price: 650 },
      { description: 'Permit & inspection', price: 175 },
    ],
  },
  {
    service: 'Ductless Mini-Split',
    items: [
      { description: '12k BTU single-zone mini-split', price: 3600 },
      { description: 'Line hide & condensate pump', price: 420 },
    ],
  },
  { service: 'Duct Cleaning', items: [{ description: 'Whole-home duct cleaning (up to 12 vents)', price: 449 }] },
  { service: 'Thermostat Upgrade', items: [{ description: 'Smart Wi-Fi thermostat installed & configured', price: 349 }] },
  {
    service: 'Commercial RTU Maintenance',
    items: [
      { description: 'Rooftop unit PM (per unit)', price: 285, qty: 4 },
      { description: 'Filter change (per unit)', price: 45, qty: 4 },
    ],
  },
]

const HOURS: Record<string, number> = {
  'AC Tune-Up': 1,
  'Furnace Tune-Up': 1,
  'AC Repair': 2,
  'Furnace Repair': 2,
  'Heat Pump Install': 8,
  'AC Replacement': 6,
  'Furnace Replacement': 6,
  'Ductless Mini-Split': 5,
  'Duct Cleaning': 3,
  'Thermostat Upgrade': 1,
  'Commercial RTU Maintenance': 4,
}
export const serviceHours = (s: string) => HOURS[s] ?? 2

export const DEFAULT_AUTOMATIONS: Automation[] = [
  { id: 'quote-expiry', name: 'Quote expiry reminder', description: 'Email the customer 2 days before an open quote expires.', enabled: true },
  { id: 'job-reminder', name: 'Appointment reminder', description: 'Text the customer the day before a scheduled visit, with the technician’s name.', enabled: true },
  { id: 'on-the-way', name: '“Technician on the way” text', description: 'Text the customer when the technician starts the job from their phone.', enabled: true },
  { id: 'review-request', name: 'Review request', description: 'Ask for a Google review 1 day after an invoice is paid.', enabled: true },
  { id: 'invoice-overdue', name: 'Overdue invoice reminder', description: 'Email a payment link when an invoice is past due.', enabled: true },
  { id: 'tuneup-recall', name: 'Seasonal tune-up recall', description: 'Invite customers with no visit in 11 months to book a tune-up.', enabled: false },
]

// Deterministic RNG so the demo data is the same on every reset.
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST = ['James', 'Maria', 'Robert', 'Linda', 'Michael', 'Patricia', 'David', 'Jennifer', 'William', 'Susan', 'Carlos', 'Aisha', 'Thomas', 'Karen', 'Daniel', 'Nancy', 'Kevin', 'Grace', 'Brian', 'Olivia', 'Anthony', 'Megan', 'Steven', 'Rachel', 'Hector', 'Priya', 'Gregory', 'Hannah', 'Victor', 'Laura', 'Samuel', 'Monica']
const LAST = ['Whitaker', 'Gonzalez', 'Harper', 'Okafor', 'Sullivan', 'Nguyen', 'Bennett', 'Castillo', 'Fleming', 'Kowalski', 'Ramirez', 'Hughes', 'Lindqvist', 'Morrison', 'Delgado', 'Chen', 'Abbott', 'Ferreira', 'Grant', 'Novak', 'Ellison', 'Brooks', 'Yamamoto', 'Price']
const BUSINESSES = ['Lakeview Dental Group', 'Oak Street Bakery', 'Riverside Self Storage', 'Northgate Church', 'Cedar Park Montessori', 'Brightline Fitness', 'Harbor Veterinary Clinic', 'Pine & Main Offices']
const STREETS = ['Maple Ave', 'Oak St', 'Birch Ln', 'Willow Dr', 'Sunset Blvd', 'Highland Rd', 'Juniper Ct', 'Elm St', 'Ridgeview Dr', 'Meadow Way', 'Lakeshore Dr', 'Aspen Trl']
const CITIES = ['Cedar Park', 'Riverside', 'Maple Grove', 'Lakewood', 'Fairview', 'Brookfield']
const EQUIPMENT = [
  'Carrier 3-ton AC (2012), Lennox 80k furnace',
  'Trane XR14 heat pump (2016)',
  'Goodman 2.5-ton AC (2009) — R-22 system',
  'Rheem 96% furnace (2019), no AC',
  'Daikin mini-split x2 (2021)',
  'York 4-ton AC (2014), attic air handler',
  'American Standard 3.5-ton heat pump (2018)',
  'Bryant 90k furnace (2008), Honeywell thermostat',
]
const NOTES = ['Gate code 4417. Dog in backyard.', 'Prefers text over calls.', 'Works from home — mornings best.', 'Elderly homeowner, daughter is the contact.', 'Has maintenance plan interest.', '', '', '']
const SOURCE_WEIGHTS: [LeadSource, number][] = [
  ['Google', 34],
  ['Referral', 22],
  ['Website', 16],
  ['Repeat customer', 14],
  ['Facebook', 8],
  ['Yelp', 6],
]

export interface SeedData {
  customers: Customer[]
  leads: Lead[]
  quotes: Quote[]
  jobs: Job[]
  invoices: Invoice[]
  activities: Activity[]
  nextQuoteNumber: number
  nextInvoiceNumber: number
}

export function buildSeed(): SeedData {
  const r = rng(42)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const int = (min: number, max: number) => Math.floor(r() * (max - min + 1)) + min
  const weighted = () => {
    const total = SOURCE_WEIGHTS.reduce((s, [, w]) => s + w, 0)
    let x = r() * total
    for (const [s, w] of SOURCE_WEIGHTS) {
      if ((x -= w) < 0) return s
    }
    return 'Google' as LeadSource
  }
  let n = 0
  const id = (p: string) => `${p}${(++n).toString(36)}`

  const now = new Date()
  const today = startOfDay(now)
  const iso = (d: Date) => d.toISOString()

  // Customers
  const customers: Customer[] = []
  for (let i = 0; i < 64; i++) {
    const commercial = i < BUSINESSES.length
    const first = pick(FIRST)
    const last = pick(LAST)
    const name = commercial ? BUSINESSES[i] : `${first} ${last}`
    const created = addDays(today, -int(20, 400))
    customers.push({
      id: id('c'),
      name,
      email: commercial
        ? `facilities@${BUSINESSES[i].toLowerCase().replace(/[^a-z]+/g, '')}.example`
        : `${first}.${last}${int(1, 99)}@example.com`.toLowerCase(),
      phone: `(555) 01${int(0, 9)}-${int(1000, 9999)}`,
      address: `${int(100, 9800)} ${pick(STREETS)}`,
      city: pick(CITIES),
      type: commercial ? 'Commercial' : 'Residential',
      source: weighted(),
      equipment: commercial ? `${int(2, 6)}x rooftop units (Carrier/Trane mix)` : pick(EQUIPMENT),
      notes: pick(NOTES),
      createdAt: iso(created),
    })
  }

  const leads: Lead[] = []
  const quotes: Quote[] = []
  const jobs: Job[] = []
  const invoices: Invoice[] = []
  const activities: Activity[] = []
  let quoteNo = 1001
  let invoiceNo = 5001

  const act = (customerId: string, type: Activity['type'], text: string, at: Date) =>
    activities.push({ id: id('a'), customerId, type, text, at: iso(at) })

  const pickService = () => {
    const x = r()
    if (x < 0.22) return 'AC Repair'
    if (x < 0.36) return 'Furnace Repair'
    if (x < 0.5) return pick(['AC Tune-Up', 'Furnace Tune-Up'])
    if (x < 0.58) return 'Heat Pump Install'
    if (x < 0.66) return 'AC Replacement'
    if (x < 0.73) return 'Furnace Replacement'
    if (x < 0.8) return 'Ductless Mini-Split'
    if (x < 0.88) return 'Duct Cleaning'
    if (x < 0.95) return 'Thermostat Upgrade'
    return 'AC Tune-Up'
  }

  const makeItems = (service: string): LineItem[] => {
    const cat = CATALOG.find((c) => c.service === service)!
    const items = cat.items.filter((_, i) => i === 0 || r() > 0.25)
    return items.map((it) => ({
      id: id('li'),
      description: it.description,
      qty: it.qty ?? 1,
      price: Math.round(it.price * (0.92 + r() * 0.16)),
    }))
  }

  const workHour = (d: Date) => setHours(startOfDay(d), int(8, 14))

  /** Create a full lead record up to the given stage. */
  const makeLead = (opts: { stage: Stage; created: Date; jobStart?: Date | null; techId?: string | null; customer?: Customer }) => {
    const customer = opts.customer ?? pick(customers.slice(BUSINESSES.length))
    const service = customer.type === 'Commercial' ? pick(['Commercial RTU Maintenance', 'AC Repair', 'Duct Cleaning']) : pickService()
    const items = makeItems(service)
    const taxRate = 8.25
    const value = quoteTotal({ items, taxRate })
    const source = r() < 0.2 ? 'Repeat customer' : customer.source
    const lead: Lead = {
      id: id('l'),
      customerId: customer.id,
      title: `${service} — ${customer.name.split(' ').slice(-1)[0]}`,
      service,
      stage: opts.stage,
      value,
      source,
      createdAt: iso(opts.created),
      updatedAt: iso(opts.created),
    }
    leads.push(lead)
    act(customer.id, 'call', `Inbound inquiry via ${source}: ${service.toLowerCase()}`, opts.created)
    if (opts.stage === 'new') return lead

    const sentAt = addHours(opts.created, int(3, 30))
    const q: Quote = {
      id: id('q'),
      number: quoteNo++,
      leadId: lead.id,
      customerId: customer.id,
      items,
      taxRate,
      notes: 'Price includes labor and a 1-year labor warranty. Manufacturer parts warranty applies.',
      status: 'sent',
      createdAt: iso(sentAt),
      sentAt: iso(sentAt),
      expiresAt: iso(addDays(sentAt, 14)),
    }
    quotes.push(q)
    act(customer.id, 'quote', `Quote #${q.number} sent (${money0(value)})`, sentAt)
    lead.updatedAt = q.sentAt!
    if (opts.stage === 'quoted') return lead
    if (opts.stage === 'lost') {
      q.status = 'declined'
      act(customer.id, 'note', `Quote #${q.number} declined — ${pick(['went with another contractor', 'price too high', 'decided to repair later', 'no response after follow-ups'])}`, addDays(sentAt, int(2, 10)))
      return lead
    }

    const acceptedAt = addHours(sentAt, int(4, 72))
    q.status = 'accepted'
    q.acceptedAt = iso(acceptedAt)
    q.signedBy = customer.name
    act(customer.id, 'quote', `Quote #${q.number} accepted online`, acceptedAt)

    const start = opts.jobStart === undefined ? workHour(addDays(acceptedAt, int(1, 5))) : opts.jobStart
    const hours = serviceHours(service)
    const techId =
      opts.techId !== undefined
        ? opts.techId
        : service.includes('Commercial')
          ? 't3'
          : hours >= 5
            ? pick(['t1', 't1', 't2', 't4'])
            : pick(TECHNICIANS).id
    const job: Job = {
      id: id('j'),
      leadId: lead.id,
      customerId: customer.id,
      title: service,
      techId: start ? techId : null,
      start: start ? iso(start) : null,
      hours,
      status: 'scheduled',
      amount: value,
      notes: '',
      photos: [],
    }
    jobs.push(job)
    if (start) act(customer.id, 'job', `Job booked for ${fmtShort(start)} with ${TECHNICIANS.find((t) => t.id === techId)!.name}`, acceptedAt)
    lead.updatedAt = q.acceptedAt!
    if (opts.stage === 'booked') return lead

    const completed = addHours(start!, hours)
    job.status = 'completed'
    job.completedAt = iso(completed)
    job.notes = pick([
      'Replaced failed part, system cooling to spec. Recommended filter change in 60 days.',
      'Work completed, customer walked through new thermostat.',
      'Cleaned coils and checked refrigerant charge. All readings normal.',
      'Installed and commissioned. Old equipment hauled away.',
    ])
    act(customer.id, 'job', `Job completed by ${TECHNICIANS.find((t) => t.id === job.techId)!.name}`, completed)
    const inv: Invoice = {
      id: id('i'),
      number: invoiceNo++,
      leadId: lead.id,
      customerId: customer.id,
      jobId: job.id,
      amount: value,
      status: 'unpaid',
      issuedAt: iso(completed),
      dueAt: iso(addDays(completed, 14)),
    }
    invoices.push(inv)
    act(customer.id, 'invoice', `Invoice #${inv.number} emailed (${money0(value)})`, completed)
    lead.updatedAt = inv.issuedAt
    if (opts.stage === 'done') return lead

    const paidAt = addDays(completed, int(0, 9))
    inv.status = 'paid'
    inv.paidAt = iso(paidAt)
    act(customer.id, 'payment', `Payment received for invoice #${inv.number} (${money0(value)})`, paidAt)
    act(customer.id, 'automation', 'Review request sent by text', addDays(paidAt, 1))
    lead.updatedAt = inv.paidAt
    return lead
  }

  // History: last 6 months of paid & lost work, with a seasonal curve.
  const seasonal = [1.0, 0.8, 0.9, 1.1, 1.4, 1.6, 1.7, 1.6, 1.2, 1.0, 1.1, 1.3]
  for (let m = 6; m >= 0; m--) {
    const monthStart = startOfMonth(subMonths(today, m))
    const cap = addDays(today, -12)
    const natural = addDays(startOfMonth(subMonths(today, m - 1)), -1)
    const monthEnd = natural > cap ? cap : natural
    if (monthEnd < monthStart) continue
    const span = Math.max(1, Math.round((monthEnd.getTime() - monthStart.getTime()) / 864e5))
    const count = Math.round(16 * seasonal[monthStart.getMonth()] * (span / 30))
    for (let i = 0; i < count; i++) {
      const created = addMinutes(addDays(monthStart, int(0, span)), int(8 * 60, 18 * 60))
      makeLead({ stage: r() < 0.32 ? 'lost' : 'paid', created })
    }
  }

  // Current pipeline
  const weekStart = today
  // Paid recently (last 10 days)
  for (let i = 0; i < 16; i++) makeLead({ stage: 'paid', created: addDays(today, -int(14, 18)) })
  // Job done, awaiting payment (one overdue)
  makeLead({ stage: 'done', created: addDays(today, -26) })
  for (let i = 0; i < 4; i++) makeLead({ stage: 'done', created: addDays(today, -int(5, 9)), jobStart: workHour(addDays(today, -int(1, 3))) })

  // Booked: build a realistic schedule for each tech from 2 days ago to 7 days ahead.
  for (let d = -1; d <= 7; d++) {
    const day = addDays(weekStart, d)
    if (day.getDay() === 0) continue
    for (const tech of TECHNICIANS) {
      if (day.getDay() === 6 && r() < 0.6) continue
      let hour = 8
      while (hour < 16) {
        if (r() < 0.25) {
          hour += 1
          continue
        }
        const lead = makeLead({
          stage: 'booked',
          created: addDays(today, -int(6, 12)),
          jobStart: setHours(day, hour),
          techId: tech.id,
          customer: tech.id === 't3' && r() < 0.6 ? pick(customers.slice(0, BUSINESSES.length)) : undefined,
        })
        const job = jobs.find((j) => j.leadId === lead.id)!
        if (job.techId !== tech.id) job.techId = tech.id
        if (hour + job.hours > 17) job.hours = Math.max(1, 17 - hour)
        hour += job.hours + (r() < 0.5 ? 1 : 0)
      }
    }
  }
  // Recently lost quotes (keeps the win rate realistic given the busy schedule)
  for (let i = 0; i < 22; i++) makeLead({ stage: 'lost', created: addDays(today, -int(5, 40)) })
  // Booked but not yet scheduled
  for (let i = 0; i < 3; i++) makeLead({ stage: 'booked', created: addDays(today, -int(5, 8)), jobStart: null })

  // Quote sent (two expiring soon)
  for (let i = 0; i < 7; i++) makeLead({ stage: 'quoted', created: addDays(today, -(i < 2 ? 12 : int(1, 8))) })
  // New inquiries
  for (let i = 0; i < 6; i++) makeLead({ stage: 'new', created: addHours(now, -int(1, 60)) })

  // Yesterday's jobs → completed with invoice
  for (const job of jobs) {
    if (job.status === 'scheduled' && job.start && new Date(job.start) < today) {
      const lead = leads.find((l) => l.id === job.leadId)!
      job.status = 'completed'
      job.completedAt = iso(addHours(new Date(job.start), job.hours))
      job.notes = 'Work completed, system tested and running normally.'
      lead.stage = 'done'
      invoices.push({
        id: id('i'),
        number: invoiceNo++,
        leadId: lead.id,
        customerId: job.customerId,
        jobId: job.id,
        amount: job.amount,
        status: 'unpaid',
        issuedAt: job.completedAt,
        dueAt: iso(addDays(new Date(job.completedAt), 14)),
      })
      act(job.customerId, 'invoice', `Invoice #${invoiceNo - 1} emailed (${money0(job.amount)})`, new Date(job.completedAt))
    }
  }

  // Nothing in the seed may be dated in the future (except scheduled job times and due dates).
  const cap = (s?: string) => (s && s > iso(now) ? iso(addMinutes(now, -int(5, 240))) : s)
  for (const l of leads) l.updatedAt = cap(l.updatedAt)!
  for (const q of quotes) {
    q.sentAt = cap(q.sentAt)
    q.acceptedAt = cap(q.acceptedAt)
    q.createdAt = cap(q.createdAt)!
  }
  for (const a of activities) a.at = cap(a.at)!
  activities.sort((a, b) => b.at.localeCompare(a.at))
  return { customers, leads, quotes, jobs, invoices, activities, nextQuoteNumber: quoteNo, nextInvoiceNumber: invoiceNo }
}

function money0(n: number) {
  return '$' + Math.round(n).toLocaleString('en-US')
}
function fmtShort(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

