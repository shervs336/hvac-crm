import clsx from 'clsx'
import { differenceInDays, subDays } from 'date-fns'
import { FilePlus2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import NewLeadModal from '../components/NewLeadModal'
import { Badge, PageHeader } from '../components/ui'
import { useStore } from '../lib/store'
import { STAGES, type Stage } from '../lib/types'
import { money } from '../lib/utils'

export default function Pipeline() {
  const { leads, customers, moveLead, showToast } = useStore()
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<Stage | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const nav = useNavigate()
  const cutoff = subDays(new Date(), 30)

  const visible = leads.filter((l) => l.stage !== 'lost' && (l.stage !== 'paid' || new Date(l.updatedAt) >= cutoff))
  const name = (id: string) => customers.find((c) => c.id === id)?.name ?? ''

  const drop = (stage: Stage) => {
    if (dragId) {
      moveLead(dragId, stage)
      if (stage === 'lost') showToast('Deal marked as lost')
    }
    setDragId(null)
    setOver(null)
  }

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle="Drag deals between stages. Paid column shows the last 30 days."
        actions={
          <button className="btn-primary" onClick={() => setNewOpen(true)}>
            <Plus size={16} /> New lead
          </button>
        }
      />
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max gap-4">
          {STAGES.map((stage) => {
            const items = visible.filter((l) => l.stage === stage.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            const total = items.reduce((s, l) => s + l.value, 0)
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(stage.id)
                }}
                onDragLeave={() => setOver(null)}
                onDrop={() => drop(stage.id)}
                className={clsx('flex w-72 flex-col rounded-xl bg-slate-100/80 p-2 transition', over === stage.id && 'ring-2 ring-brand-500')}
              >
                <div className="flex items-center justify-between px-2 py-2">
                  <div className="flex items-center gap-2">
                    <span className={clsx('size-2 rounded-full', stage.color)} />
                    <span className="text-sm font-semibold">{stage.label}</span>
                    <span className="rounded-full bg-white px-1.5 text-xs text-slate-500">{items.length}</span>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-slate-500">{money(total)}</span>
                </div>
                <div className="flex max-h-[calc(100vh-240px)] flex-col gap-2 overflow-y-auto p-0.5">
                  {items.map((l) => {
                    const age = differenceInDays(new Date(), new Date(l.updatedAt))
                    return (
                      <div
                        key={l.id}
                        draggable
                        onDragStart={() => setDragId(l.id)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => nav(`/customers/${l.customerId}`)}
                        className={clsx(
                          'group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-xs transition hover:border-brand-500 active:cursor-grabbing',
                          dragId === l.id && 'opacity-40',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug">{l.service}</p>
                          <span className="text-sm font-semibold tabular-nums">{money(l.value)}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{name(l.customerId)}</p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <Badge>{l.source}</Badge>
                          <span className={clsx('text-[11px]', age > 5 && stage.id !== 'paid' ? 'font-medium text-amber-600' : 'text-slate-400')}>
                            {age === 0 ? 'today' : `${age}d in stage`}
                          </span>
                        </div>
                        {l.stage === 'new' && (
                          <Link
                            to={`/quotes/new?lead=${l.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2.5 flex items-center justify-center gap-1.5 rounded-md border border-dashed border-brand-500/50 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
                          >
                            <FilePlus2 size={13} /> Build quote
                          </Link>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setOver('lost')
            }}
            onDragLeave={() => setOver(null)}
            onDrop={() => drop('lost')}
            className={clsx(
              'flex w-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-xs text-slate-400 transition',
              over === 'lost' ? 'border-red-400 bg-red-50 text-red-500' : 'border-slate-300',
            )}
          >
            <Trash2 size={18} />
            Drop to mark lost
          </div>
        </div>
      </div>
      <NewLeadModal open={newOpen} onClose={() => setNewOpen(false)} />
    </>
  )
}
