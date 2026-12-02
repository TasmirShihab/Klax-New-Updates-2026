import { useState } from 'react'
import { Search } from 'lucide-react'
import { Card, Switch } from './parts'
import { REGIONS, initialModels, initialRegionsOn, type Model, type RegionId } from '../../../lib/models'
import { workspace } from '../../../lib/team'

type Show = 'all' | 'active' | 'inactive'

const TILE: Record<string, string> = { 'Anthropic (Bedrock)': 'An', Azure: 'Az', TensorX: 'Tx' }

/**
 * Account · Models, for admins. Two levels of the same yes or no: a region, and
 * each model inside it. Turning a region off keeps its choices, so turning it back
 * on restores them. One chat model always stays on, or Buddy couldn't answer anyone.
 */
export function ModelsTab({ onToast }: { onToast: (m: string) => void }) {
  const [models, setModels] = useState(initialModels)
  const [regionsOn, setRegionsOn] = useState(initialRegionsOn)
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<Show>('all')

  const isLive = (m: Model) => m.active && regionsOn[m.region]
  const live = models.filter(isLive)
  const leavesNoChat = (leaving: (m: Model) => boolean) => !live.some((m) => m.chat && !leaving(m))
  const refuse = () => onToast('Keep at least one chat model active so Buddy can answer people')

  function toggleModel(m: Model) {
    if (m.active && m.chat && leavesNoChat((x) => x.id === m.id)) return refuse()
    setModels((list) => list.map((x) => (x.id === m.id ? { ...x, active: !x.active } : x)))
    onToast(`${m.name} ${m.active ? 'turned off' : 'turned on'}`)
  }

  function toggleRegion(id: RegionId, name: string) {
    const on = regionsOn[id]
    if (on && leavesNoChat((m) => m.region === id)) return refuse()
    setRegionsOn((all) => ({ ...all, [id]: !on }))
    onToast(`${name} turned ${on ? 'off' : 'on'}`)
  }

  const q = query.trim().toLowerCase()
  const matches = (m: Model) => (show === 'all' || isLive(m) === (show === 'active')) && (!q || [m.name, m.provider, m.modelId, m.tag ?? ''].some((v) => v.toLowerCase().includes(q)))
  const regions = REGIONS.map((r) => ({ ...r, all: models.filter((m) => m.region === r.id), rows: models.filter((m) => m.region === r.id && matches(m)) })).filter((r) => r.rows.length > 0 || (!q && show === 'all'))

  const pills: [Show, string, number][] = [
    ['all', 'All', models.length],
    ['active', 'Active', live.length],
    ['inactive', 'Inactive', models.length - live.length],
  ]

  return (
    <div className="flex flex-col gap-[16px]">
      <p className="text-sm/[var(--leading-snug)] text-grey-600">Choose which models everyone in {workspace} can use. Changes apply right away.</p>

      <div className="flex flex-wrap items-center gap-[10px]">
        <label className="flex h-[40px] w-full items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400 md:max-w-[320px]">
          <Search size={16} className="shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search models, providers or tags" aria-label="Search models, providers or tags" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
        </label>
        <div role="radiogroup" aria-label="Show" className="flex flex-wrap gap-[8px] md:ml-auto">
          {pills.map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={show === id}
              onClick={() => setShow(id)}
              className={`flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] border border-solid px-[14px] text-sm font-medium ${
                show === id ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-900 hover:bg-grey-50'
              }`}
            >
              {label} <span className={`figures text-xs ${show === id ? 'text-grey-200' : 'text-grey-500'}`}>{count}</span>
            </button>
          ))}
        </div>
      </div>

      {regions.map((r) => {
        const on = regionsOn[r.id]
        const picked = r.all.filter((m) => m.active).length
        return (
          <Card
            key={r.id}
            title={r.name}
            sub={on ? `${picked} of ${r.all.length} active` : `Off. None of these can be used.${picked ? ` Turn it on to bring back the ${picked} you chose.` : ''}`}
            right={<Switch on={on} label={`All ${r.name}`} onChange={() => toggleRegion(r.id, r.name)} />}
          >
            <ul>
              {r.rows.map((m) => (
                <li key={m.id} className="grid grid-cols-[36px_minmax(0,1fr)_42px] items-center gap-x-[12px] border-b border-solid border-rule py-[12px] last:border-b-0 @2xl:grid-cols-[36px_minmax(0,5fr)_minmax(0,3fr)_minmax(0,5fr)_42px] @2xl:gap-x-[16px]">
                  <span aria-hidden className={`flex size-[36px] items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-xs font-medium ${on ? 'text-grey-950' : 'text-grey-500'}`}>{TILE[m.provider]}</span>
                  <div className="flex min-w-0 flex-col">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-[8px]">
                      <span className={`min-w-0 truncate text-sm/[var(--leading-relaxed)] font-medium ${on ? 'text-grey-950' : 'text-grey-500'}`}>{m.name}</span>
                      {m.tag && <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[8px] text-xs/[18px] text-grey-600">{m.tag}</span>}
                    </span>
                    <span title={m.modelId} className="truncate text-xs/[var(--leading-snug)] text-grey-500 @2xl:hidden">{m.provider} · {m.modelId}</span>
                  </div>
                  <span className={`hidden truncate text-sm @2xl:block ${on ? 'text-grey-800' : 'text-grey-500'}`}>{m.provider}</span>
                  <span title={m.modelId} className="figures hidden truncate text-xs text-grey-500 @2xl:block">{m.modelId}</span>
                  <Switch on={m.active} disabled={!on} label={`${m.name} active`} onChange={() => toggleModel(m)} />
                </li>
              ))}
            </ul>
          </Card>
        )
      })}

      {regions.length === 0 && <p className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[16px] py-[48px] text-center text-sm text-grey-600">No model matches that search or filter.</p>}
    </div>
  )
}
