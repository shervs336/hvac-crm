import clsx from 'clsx'
import { format } from 'date-fns'
import { Play, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActivityItem, PageHeader } from '../components/ui'
import { useStore } from '../lib/store'

export default function Automations() {
  const { automations, toggleAutomation, runAutomations, activities, customers, showToast } = useStore()
  const log = activities.filter((a) => a.type === 'automation').slice(0, 25)
  const name = (id: string) => customers.find((c) => c.id === id)?.name ?? ''

  return (
    <>
      <PageHeader
        title="Automations"
        subtitle="Follow-ups that run on their own so nothing slips through the cracks."
        actions={
          <button
            className="btn-primary"
            onClick={() => {
              const n = runAutomations()
              showToast(n ? `${n} message${n > 1 ? 's' : ''} sent` : 'Nothing due right now')
            }}
          >
            <Play size={15} /> Run now
          </button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-5">
        <ul className="space-y-3 xl:col-span-3">
          {automations.map((a) => (
            <li key={a.id} className="card flex items-center gap-4 p-4">
              <span className={clsx('flex size-10 shrink-0 items-center justify-center rounded-lg', a.enabled ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400')}>
                <Zap size={18} />
              </span>
              <div className="flex-1">
                <div className="font-medium">{a.name}</div>
                <div className="text-sm text-slate-500">{a.description}</div>
              </div>
              <button
                role="switch"
                aria-checked={a.enabled}
                aria-label={a.name}
                onClick={() => toggleAutomation(a.id)}
                className={clsx('relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition', a.enabled ? 'bg-brand-600' : 'bg-slate-300')}
              >
                <span className={clsx('absolute top-0.5 size-5 rounded-full bg-white shadow transition', a.enabled ? 'left-[22px]' : 'left-0.5')} />
              </button>
            </li>
          ))}
        </ul>
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold">Sent automatically</h2>
          <ul className="mt-4 space-y-4">
            {log.map((a) => (
              <ActivityItem
                key={a.id}
                {...a}
                sub={
                  <>
                    <Link to={`/customers/${a.customerId}`} className="hover:underline">
                      {name(a.customerId)}
                    </Link>{' '}
                    · {format(new Date(a.at), 'MMM d')}
                  </>
                }
              />
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
