import clsx from 'clsx'
import { addDays, format, isSameDay, startOfDay } from 'date-fns'
import { ArrowLeft, Camera, CheckCircle2, ChevronRight, Clock, Monitor, Navigation, Phone, Play, Thermometer, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Toast } from '../components/ui'
import { TECHNICIANS, useStore } from '../lib/store'
import { money, resizeImage } from '../lib/utils'

/** Mobile app for technicians in the field. Shown inside a phone frame on desktop. */
export default function TechApp() {
  const [techId, setTechId] = useState(TECHNICIANS[0].id)
  const [jobId, setJobId] = useState<string | null>(null)
  const [dayOffset, setDayOffset] = useState(0)

  return (
    <div className="flex min-h-full items-start justify-center bg-slate-200 sm:py-8">
      <div className="no-print fixed top-4 left-4 hidden sm:block">
        <Link to="/" className="btn-secondary">
          <Monitor size={15} /> Back to office view
        </Link>
      </div>
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-50 sm:h-[820px] sm:w-[390px] sm:rounded-[2.5rem] sm:border-[10px] sm:border-slate-900 sm:shadow-2xl sm:[transform:translateZ(0)]">
        {jobId ? (
          <JobScreen jobId={jobId} onBack={() => setJobId(null)} />
        ) : (
          <JobList techId={techId} setTechId={setTechId} onOpen={setJobId} dayOffset={dayOffset} setDayOffset={setDayOffset} />
        )}
        <Toast />
      </div>
    </div>
  )
}

function JobList({
  techId,
  setTechId,
  onOpen,
  dayOffset,
  setDayOffset,
}: {
  techId: string
  setTechId: (id: string) => void
  onOpen: (id: string) => void
  dayOffset: number
  setDayOffset: (n: number) => void
}) {
  const { jobs, customers } = useStore()
  const tech = TECHNICIANS.find((t) => t.id === techId)!
  const day = addDays(startOfDay(new Date()), dayOffset)
  const list = jobs.filter((j) => j.techId === techId && j.start && isSameDay(new Date(j.start), day)).sort((a, b) => a.start!.localeCompare(b.start!))
  const done = list.filter((j) => j.status === 'completed').length

  return (
    <>
      <header className="bg-slate-900 px-5 pt-6 pb-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Signed in as</div>
            <select value={techId} onChange={(e) => setTechId(e.target.value)} className="-ml-1 bg-transparent text-lg font-semibold outline-none">
              {TECHNICIANS.map((t) => (
                <option key={t.id} value={t.id} className="text-slate-900">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <span className={clsx('flex size-10 items-center justify-center rounded-full text-sm font-semibold', tech.color)}>{tech.initials}</span>
        </div>
        <div className="mt-4 flex gap-1.5">
          {[0, 1, 2].map((o) => (
            <button
              key={o}
              onClick={() => setDayOffset(o)}
              className={clsx('flex-1 rounded-lg py-1.5 text-xs font-medium', dayOffset === o ? 'bg-white text-slate-900' : 'bg-white/10 text-slate-300')}
            >
              {o === 0 ? 'Today' : o === 1 ? 'Tomorrow' : format(addDays(new Date(), o), 'EEE d')}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-slate-300">
            {list.length} job{list.length !== 1 && 's'} · {done} done
          </span>
          <div className="h-1.5 w-28 rounded-full bg-white/15">
            <div className="h-1.5 rounded-full bg-emerald-400" style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} />
          </div>
        </div>
      </header>
      <ul className="flex-1 space-y-3 overflow-y-auto p-4">
        {list.length === 0 && <li className="pt-10 text-center text-sm text-slate-400">No jobs scheduled.</li>}
        {list.map((j) => {
          const c = customers.find((x) => x.id === j.customerId)!
          return (
            <li key={j.id}>
              <button onClick={() => onOpen(j.id)} className="card flex w-full items-center gap-3 p-4 text-left active:bg-slate-50">
                <div className="w-14 shrink-0 text-center">
                  <div className="text-sm font-semibold">{format(new Date(j.start!), 'h:mm')}</div>
                  <div className="text-[11px] text-slate-500">{format(new Date(j.start!), 'a')}</div>
                </div>
                <div className="min-w-0 flex-1 border-l border-slate-100 pl-3">
                  <div className="truncate font-medium">{j.title}</div>
                  <div className="truncate text-sm text-slate-500">{c.name}</div>
                  <div className="truncate text-xs text-slate-400">
                    {c.address}, {c.city}
                  </div>
                </div>
                {j.status === 'completed' ? (
                  <CheckCircle2 className="shrink-0 text-emerald-500" size={20} />
                ) : j.status === 'in_progress' ? (
                  <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-medium text-orange-700">On site</span>
                ) : (
                  <ChevronRight className="shrink-0 text-slate-300" size={20} />
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function JobScreen({ jobId, onBack }: { jobId: string; onBack: () => void }) {
  const { jobs, customers, quotes, startJob, addPhoto, removePhoto, completeJob, showToast, nextInvoiceNumber } = useStore()
  const job = jobs.find((j) => j.id === jobId)!
  const c = customers.find((x) => x.id === job.customerId)!
  const quote = quotes.find((q) => q.leadId === job.leadId && q.status === 'accepted')
  const [notes, setNotes] = useState(job.notes)
  const [justDone, setJustDone] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const kindRef = useRef<'before' | 'after'>('before')

  const pickPhoto = (kind: 'before' | 'after') => {
    kindRef.current = kind
    fileRef.current?.click()
  }
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    for (const f of files) addPhoto(job.id, kindRef.current, await resizeImage(f))
    e.target.value = ''
  }

  if (justDone !== null)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 size={34} />
        </span>
        <div>
          <div className="text-xl font-semibold">Job complete</div>
          <p className="mt-1 text-sm text-slate-500">
            Invoice #{justDone} for {money(job.amount, true)} was emailed to {c.name.split(' ')[0]}. The office can see it now.
          </p>
        </div>
        <button className="btn-primary mt-2 w-full py-3" onClick={onBack}>
          Next job
        </button>
      </div>
    )

  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.address}, ${c.city}`)}`
  return (
    <>
      <header className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-3">
        <button onClick={onBack} className="btn-ghost p-1.5" aria-label="Back">
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0">
          <div className="truncate font-semibold">{job.title}</div>
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Clock size={12} /> {format(new Date(job.start!), 'h:mm a')} · {job.hours}h
          </div>
        </div>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <section className="card p-4">
          <div className="font-medium">{c.name}</div>
          <div className="text-sm text-slate-500">
            {c.address}, {c.city}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={`tel:${c.phone}`} className="btn-secondary">
              <Phone size={15} /> Call
            </a>
            <a href={maps} target="_blank" rel="noreferrer" className="btn-secondary">
              <Navigation size={15} /> Directions
            </a>
          </div>
          {c.notes && <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-800">{c.notes}</p>}
          {c.equipment && (
            <p className="mt-3 flex items-start gap-2 text-sm text-slate-600">
              <Thermometer size={15} className="mt-0.5 shrink-0 text-slate-400" /> {c.equipment}
            </p>
          )}
        </section>

        {quote && (
          <section className="card p-4">
            <h3 className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">Approved work</h3>
            <ul className="space-y-1.5 text-sm">
              {quote.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>
                    {i.qty > 1 && `${i.qty}× `}
                    {i.description}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 border-t border-slate-100 pt-2 text-right text-sm font-semibold">{money(job.amount, true)}</div>
          </section>
        )}

        {job.status !== 'scheduled' && (
          <section className="card p-4">
            <h3 className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">Photos</h3>
            <div className="grid grid-cols-3 gap-2">
              {job.photos.map((p) => (
                <div key={p.id} className="relative">
                  <img src={p.src} alt={`${p.kind} photo`} className="aspect-square w-full rounded-lg object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white capitalize">{p.kind}</span>
                  {job.status !== 'completed' && (
                    <button onClick={() => removePhoto(job.id, p.id)} className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white" aria-label="Remove photo">
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {job.status !== 'completed' && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button className="btn-secondary" onClick={() => pickPhoto('before')}>
                  <Camera size={15} /> Before
                </button>
                <button className="btn-secondary" onClick={() => pickPhoto('after')}>
                  <Camera size={15} /> After
                </button>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={onFile} />
          </section>
        )}

        {job.status !== 'scheduled' && (
          <section className="card p-4">
            <h3 className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">Work notes</h3>
            {job.status === 'completed' ? (
              <p className="text-sm text-slate-600">{job.notes || '—'}</p>
            ) : (
              <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did you find and fix?" />
            )}
          </section>
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white p-4">
        {job.status === 'scheduled' && (
          <button
            className="btn w-full bg-heat-500 py-3 text-base text-white hover:bg-orange-600"
            onClick={() => {
              startJob(job.id)
              showToast(`Customer texted that you’re on the way`)
            }}
          >
            <Play size={17} /> Start job
          </button>
        )}
        {job.status === 'in_progress' && (
          <button
            className="btn w-full bg-emerald-600 py-3 text-base text-white hover:bg-emerald-700"
            onClick={() => {
              setJustDone(nextInvoiceNumber)
              completeJob(job.id, notes)
            }}
          >
            <CheckCircle2 size={17} /> Complete & send invoice
          </button>
        )}
        {job.status === 'completed' && <div className="text-center text-sm font-medium text-emerald-600">Completed {job.completedAt && format(new Date(job.completedAt), 'h:mm a')}</div>}
      </footer>
    </>
  )
}
