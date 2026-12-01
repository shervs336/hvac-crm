import clsx from 'clsx'
import { addDays, addMinutes, format, isSameDay, isToday, setHours, startOfDay } from 'date-fns'
import { ChevronLeft, ChevronRight, Clock, GripVertical, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, Modal, PageHeader } from '../components/ui'
import { TECHNICIANS, useStore } from '../lib/store'
import type { Job } from '../lib/types'
import { money } from '../lib/utils'

const START = 7
const END = 19
const PX = 56 // pixels per hour

export default function Schedule() {
  const { jobs, customers, scheduleJob, showToast } = useStore()
  const [day, setDay] = useState(() => startOfDay(new Date()))
  const [drag, setDrag] = useState<string | null>(null)
  const [hover, setHover] = useState<{ tech: string; hour: number } | null>(null)
  const [open, setOpen] = useState<Job | null>(null)
  const cust = (id: string) => customers.find((c) => c.id === id)

  const dayJobs = jobs.filter((j) => j.start && isSameDay(new Date(j.start), day))
  const unscheduled = jobs.filter((j) => !j.start && j.status !== 'completed')
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfDay(new Date()), i - 1))

  const hourFromEvent = (e: React.DragEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const h = START + Math.floor(((e.clientY - rect.top) / PX) * 2) / 2
    return Math.max(START, Math.min(END - 1, h))
  }

  const onDrop = (e: React.DragEvent, techId: string) => {
    e.preventDefault()
    if (!drag) return
    const hour = hourFromEvent(e)
    const start = addMinutes(setHours(day, Math.floor(hour)), (hour % 1) * 60)
    scheduleJob(drag, techId, start.toISOString())
    const job = jobs.find((j) => j.id === drag)!
    showToast(`${job.title} → ${TECHNICIANS.find((t) => t.id === techId)!.name.split(' ')[0]}, ${format(start, 'EEE h:mm a')}`)
    setDrag(null)
    setHover(null)
  }

  return (
    <>
      <PageHeader
        title="Schedule"
        subtitle="Drag jobs onto a technician’s column to book or reassign them."
        actions={
          <div className="flex items-center gap-1">
            <button className="btn-secondary px-2" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
              <ChevronLeft size={16} />
            </button>
            <button className="btn-secondary" onClick={() => setDay(startOfDay(new Date()))}>
              Today
            </button>
            <button className="btn-secondary px-2" onClick={() => setDay(addDays(day, 1))} aria-label="Next day">
              <ChevronRight size={16} />
            </button>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-7 gap-2">
        {week.map((d) => {
          const count = jobs.filter((j) => j.start && isSameDay(new Date(j.start), d)).length
          const hrs = jobs.filter((j) => j.start && isSameDay(new Date(j.start), d)).reduce((s, j) => s + j.hours, 0)
          const util = Math.min(100, (hrs / (TECHNICIANS.length * 9)) * 100)
          return (
            <button
              key={d.toISOString()}
              onClick={() => setDay(d)}
              className={clsx('card p-2.5 text-left transition hover:border-brand-500', isSameDay(d, day) && 'border-brand-500 ring-2 ring-brand-100')}
            >
              <div className={clsx('text-xs', isToday(d) ? 'font-semibold text-brand-600' : 'text-slate-500')}>{format(d, 'EEE')}</div>
              <div className="text-lg font-semibold">{format(d, 'd')}</div>
              <div className="text-[11px] text-slate-500">{count} jobs</div>
              <div className="mt-1.5 h-1 rounded-full bg-slate-100">
                <div className={clsx('h-1 rounded-full', util > 85 ? 'bg-heat-500' : 'bg-brand-500')} style={{ width: `${util}%` }} />
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-4 xl:flex-row">
        <aside className="card shrink-0 p-3 xl:w-64">
          <h2 className="px-1 text-sm font-semibold">Needs scheduling</h2>
          <p className="mb-3 px-1 text-xs text-slate-500">Accepted quotes waiting for a time slot</p>
          <div className="space-y-2">
            {unscheduled.length === 0 && <p className="px-1 text-xs text-slate-400">All caught up 🎉</p>}
            {unscheduled.map((j) => (
              <div
                key={j.id}
                draggable
                onDragStart={() => setDrag(j.id)}
                onDragEnd={() => setDrag(null)}
                className="flex cursor-grab items-start gap-2 rounded-lg border border-dashed border-brand-500/50 bg-brand-50 p-2.5 active:cursor-grabbing"
              >
                <GripVertical size={14} className="mt-0.5 shrink-0 text-brand-500" />
                <div className="min-w-0">
                  <div className="text-sm font-medium">{j.title}</div>
                  <div className="truncate text-xs text-slate-500">{cust(j.customerId)?.name}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {j.hours}h · {money(j.amount)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="card min-w-0 flex-1 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="sticky top-0 z-10 grid grid-cols-[56px_repeat(4,1fr)] border-b border-slate-200 bg-white">
              <div />
              {TECHNICIANS.map((t) => {
                const hrs = dayJobs.filter((j) => j.techId === t.id).reduce((s, j) => s + j.hours, 0)
                return (
                  <div key={t.id} className="flex items-center gap-2 border-l border-slate-100 px-3 py-2.5">
                    <Avatar initials={t.initials} className={t.color} />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-sm font-medium">{t.name}</div>
                      <div className="text-[11px] text-slate-500">{hrs}h booked · {t.skills}</div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="grid grid-cols-[56px_repeat(4,1fr)]">
              <div>
                {Array.from({ length: END - START }, (_, i) => (
                  <div key={i} style={{ height: PX }} className="pr-2 text-right text-[11px] text-slate-400">
                    <span className="relative -top-2">{format(setHours(day, START + i), 'h a')}</span>
                  </div>
                ))}
              </div>
              {TECHNICIANS.map((t) => (
                <div
                  key={t.id}
                  className="relative border-l border-slate-100"
                  style={{ height: (END - START) * PX }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setHover({ tech: t.id, hour: hourFromEvent(e) })
                  }}
                  onDragLeave={() => setHover(null)}
                  onDrop={(e) => onDrop(e, t.id)}
                >
                  {Array.from({ length: END - START }, (_, i) => (
                    <div key={i} className="border-t border-slate-100" style={{ height: PX }} />
                  ))}
                  {hover?.tech === t.id && drag && (
                    <div
                      className="pointer-events-none absolute inset-x-1 rounded-md border-2 border-dashed border-brand-500 bg-brand-50/70"
                      style={{ top: (hover.hour - START) * PX, height: (jobs.find((j) => j.id === drag)?.hours ?? 1) * PX }}
                    />
                  )}
                  {dayJobs
                    .filter((j) => j.techId === t.id)
                    .map((j) => {
                      const s = new Date(j.start!)
                      const top = (s.getHours() + s.getMinutes() / 60 - START) * PX
                      const c = cust(j.customerId)
                      return (
                        <div
                          key={j.id}
                          draggable={j.status !== 'completed'}
                          onDragStart={() => setDrag(j.id)}
                          onDragEnd={() => setDrag(null)}
                          onClick={() => setOpen(j)}
                          className={clsx(
                            'absolute inset-x-1 cursor-pointer overflow-hidden rounded-md border-l-4 px-2 py-1 text-xs shadow-sm transition hover:shadow-md',
                            j.status === 'completed' ? 'border-slate-300 bg-slate-100 text-slate-500' : 'bg-white',
                            drag === j.id && 'opacity-40',
                          )}
                          style={{ top: top + 1, height: j.hours * PX - 2, borderLeftColor: j.status === 'completed' ? undefined : t.hex }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-semibold text-slate-800">{j.title}</span>
                            {j.status === 'in_progress' && <span className="size-2 shrink-0 animate-pulse rounded-full bg-orange-500" />}
                          </div>
                          <div className="truncate text-slate-500">{c?.name}</div>
                          {j.hours >= 2 && (
                            <div className="truncate text-slate-400">
                              {format(s, 'h:mm')}–{format(addMinutes(s, j.hours * 60), 'h:mm a')} · {c?.city}
                            </div>
                          )}
                        </div>
                      )
                    })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {open && <JobModal job={jobs.find((j) => j.id === open.id)!} onClose={() => setOpen(null)} />}
    </>
  )
}

function JobModal({ job, onClose }: { job: Job; onClose: () => void }) {
  const { customers, scheduleJob, unscheduleJob, showToast } = useStore()
  const c = customers.find((x) => x.id === job.customerId)!
  const [tech, setTech] = useState(job.techId ?? TECHNICIANS[0].id)
  const [when, setWhen] = useState(job.start ? format(new Date(job.start), "yyyy-MM-dd'T'HH:mm") : '')
  const done = job.status === 'completed'
  return (
    <Modal open onClose={onClose} title={job.title}>
      <div className="space-y-4 text-sm">
        <div className="flex items-center gap-2">
          <Badge color={done ? 'green' : job.status === 'in_progress' ? 'amber' : 'blue'}>{job.status.replace('_', ' ')}</Badge>
          <span className="text-slate-500">{money(job.amount)}</span>
        </div>
        <div>
          <Link to={`/customers/${c.id}`} className="font-medium text-brand-700 hover:underline">
            {c.name}
          </Link>
          <div className="mt-1 flex items-center gap-1.5 text-slate-600">
            <MapPin size={14} /> {c.address}, {c.city}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-slate-600">
            <Clock size={14} /> {job.hours} hour{job.hours > 1 && 's'}
          </div>
          {c.notes && <p className="mt-2 rounded-md bg-amber-50 p-2 text-amber-800">{c.notes}</p>}
          {job.notes && <p className="mt-2 rounded-md bg-slate-50 p-2 text-slate-600">{job.notes}</p>}
        </div>
        {!done && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Technician</label>
                <select className="input" value={tech} onChange={(e) => setTech(e.target.value)}>
                  {TECHNICIANS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Start</label>
                <input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-between">
              <button
                className="btn-ghost text-red-600"
                onClick={() => {
                  unscheduleJob(job.id)
                  showToast('Moved back to “Needs scheduling”')
                  onClose()
                }}
              >
                Unschedule
              </button>
              <button
                className="btn-primary"
                disabled={!when}
                onClick={() => {
                  scheduleJob(job.id, tech, new Date(when).toISOString())
                  showToast('Job updated')
                  onClose()
                }}
              >
                Save
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
