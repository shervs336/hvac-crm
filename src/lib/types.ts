export type Stage = 'new' | 'quoted' | 'booked' | 'done' | 'paid' | 'lost'

export const STAGES: { id: Exclude<Stage, 'lost'>; label: string; color: string }[] = [
  { id: 'new', label: 'New inquiry', color: 'bg-slate-400' },
  { id: 'quoted', label: 'Quote sent', color: 'bg-amber-500' },
  { id: 'booked', label: 'Booked', color: 'bg-brand-500' },
  { id: 'done', label: 'Job done', color: 'bg-violet-500' },
  { id: 'paid', label: 'Paid', color: 'bg-emerald-500' },
]

export type LeadSource = 'Google' | 'Referral' | 'Website' | 'Facebook' | 'Yelp' | 'Repeat customer'
export const LEAD_SOURCES: LeadSource[] = ['Google', 'Referral', 'Website', 'Facebook', 'Yelp', 'Repeat customer']

export interface Technician {
  id: string
  name: string
  initials: string
  color: string // tailwind bg class
  hex: string
  phone: string
  skills: string
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  city: string
  type: 'Residential' | 'Commercial'
  source: LeadSource
  equipment: string
  notes: string
  createdAt: string
}

export interface Lead {
  id: string
  customerId: string
  title: string
  service: string
  stage: Stage
  value: number
  source: LeadSource
  createdAt: string
  updatedAt: string
}

export interface LineItem {
  id: string
  description: string
  qty: number
  price: number
}

export interface Quote {
  id: string
  number: number
  leadId: string
  customerId: string
  items: LineItem[]
  taxRate: number
  notes: string
  status: 'draft' | 'sent' | 'accepted' | 'declined'
  createdAt: string
  sentAt?: string
  expiresAt: string
  acceptedAt?: string
  signedBy?: string
}

export interface Job {
  id: string
  leadId: string
  customerId: string
  title: string
  techId: string | null
  start: string | null
  hours: number
  status: 'scheduled' | 'in_progress' | 'completed'
  amount: number
  notes: string
  photos: { id: string; kind: 'before' | 'after'; src: string }[]
  completedAt?: string
}

export interface Invoice {
  id: string
  number: number
  leadId: string
  customerId: string
  jobId: string
  amount: number
  status: 'unpaid' | 'paid'
  issuedAt: string
  dueAt: string
  paidAt?: string
}

export type ActivityType = 'call' | 'email' | 'sms' | 'note' | 'quote' | 'job' | 'invoice' | 'payment' | 'automation'

export interface Activity {
  id: string
  customerId: string
  type: ActivityType
  text: string
  at: string
}

export interface Automation {
  id: string
  name: string
  description: string
  enabled: boolean
}

export interface CatalogItem {
  service: string
  items: { description: string; price: number; qty?: number }[]
}
