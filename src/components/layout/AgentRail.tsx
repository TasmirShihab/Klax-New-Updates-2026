import { useMemo, useState } from 'react'
import { useI18n, type MessageKey } from '../../i18n'
import { TintIcon } from '../ui/Icon'
import { AgentAvatar } from './AgentAvatar'
import { agentName, BUDDY, USER_AGENTS, type Agent, type AgentStatus } from '../../lib/agents'
import iconSearch from '../../assets/icons/search.svg'
import iconSidebarCollapse from '../../assets/icons/sidebar-collapse.svg'
import iconPlus from '../../assets/icons/nav-plus.svg'

type Filter = 'all' | 'running' | 'scheduled' | 'failed'

const FILTERS: { id: Filter; labelKey: MessageKey }[] = [
  { id: 'all', labelKey: 'agents.rail.filter.all' },
  { id: 'running', labelKey: 'agents.rail.filter.running' },
  { id: 'scheduled', labelKey: 'agents.rail.filter.scheduled' },
  { id: 'failed', labelKey: 'agents.rail.filter.failed' },
]

/** Sort order matches how the rail is read: live work first. */
const STATUS_RANK: Record<AgentStatus, number> = {
  running: 0,
  failed: 1,
  scheduled: 2,
  idle: 3,
}

type AgentRailProps = {
  /** The agent the composer is addressing, so the rail can mark it. */
  selectedAgentId?: string
  onSelectAgent?: (agent: Agent) => void
  onCreateAgent?: () => void
  /**
   * Controlled by the shell, because the shell owns the grid track that gives
   * the rail its width — animating the rail's own `width` would thrash layout.
   */
  expanded: boolean
  onToggle: () => void
}

/**
 * The agent rail: the standing answer to "what is working for me right now",
 * parked between the app's navigation and the work itself.
 *
 * Collapsed it is a column of marks — enough to see that something is running
 * without giving up canvas. Expanded it is the full roster with search and
 * filters. Buddy always heads the list: it is the agent you can talk to, so it
 * belongs in the same place as the ones you built.
 */
export function AgentRail({
  selectedAgentId,
  onSelectAgent,
  onCreateAgent,
  expanded,
  onToggle,
}: AgentRailProps) {
  const { t } = useI18n()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const roster = useMemo<Agent[]>(() => [BUDDY, ...USER_AGENTS], [])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return roster
      .filter((agent) => {
        if (filter !== 'all' && agent.kind === 'buddy') return false
        if (filter !== 'all' && agent.status !== filter) return false
        if (!needle) return true
        const haystack = `${agentName(agent, t)} ${agent.description ?? ''} ${agent.project ?? ''}`
        return haystack.toLowerCase().includes(needle)
      })
      .sort((a, b) => {
        // Buddy is not ranked with the rest; it is the front door.
        if (a.kind === 'buddy') return -1
        if (b.kind === 'buddy') return 1
        return STATUS_RANK[a.status ?? 'idle'] - STATUS_RANK[b.status ?? 'idle']
      })
  }, [roster, filter, query, t])

  const runningCount = USER_AGENTS.filter((agent) => agent.status === 'running').length

  return (
    <aside
      aria-label={t('agents.rail.title')}
      className="agent-rail flex h-full w-full min-w-0 flex-col overflow-hidden border-r border-solid border-rule bg-white"
    >
      {/* Header: the toggle is the one control both states share, so it keeps
          its position and only its direction changes. */}
      <div
        className={`flex h-[64px] shrink-0 items-center gap-[8px] ${
          expanded ? 'px-[16px]' : 'justify-center px-[8px]'
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={expanded ? t('agents.rail.collapse') : t('agents.rail.expand')}
          title={expanded ? t('agents.rail.collapse') : t('agents.rail.expand')}
          className="flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors duration-200 hover:bg-grey-50 hover:text-grey-950"
        >
          <TintIcon src={iconSidebarCollapse} size={18} className={expanded ? '' : 'rotate-180'} />
        </button>

        {expanded ? (
          <>
            <h2 className="flex-1 truncate text-base/[var(--leading-snug)] font-medium text-grey-950">
              {t('agents.rail.title')}
            </h2>
            <button
              type="button"
              onClick={onCreateAgent}
              aria-label={t('agents.rail.newAgent')}
              title={t('agents.rail.newAgent')}
              className="flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-solid border-rule text-grey-600 transition-colors duration-200 hover:border-rule-strong hover:text-grey-950"
            >
              <TintIcon src={iconPlus} size={16} />
            </button>
          </>
        ) : null}
      </div>

      {expanded ? (
        <>
          <div className="shrink-0 px-[16px] pt-[12px]">
            <div className="flex items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-50 px-[12px] focus-within:bg-grey-100">
              <TintIcon src={iconSearch} size={16} className="text-grey-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={t('agents.rail.search')}
                placeholder={t('agents.rail.searchPlaceholder')}
                className="h-[36px] min-w-0 flex-1 border-0 bg-transparent text-sm/[var(--leading-snug)] text-grey-900 outline-none placeholder:text-grey-500"
              />
            </div>
          </div>

          {/* Filters scroll rather than wrap: a wrapping filter row changes the
              list's start position every time a label gets longer in another
              language. */}
          <div className="agent-rail__filters shrink-0 overflow-x-auto px-[16px] py-[12px]">
            <div role="group" aria-label={t('agents.rail.title')} className="flex gap-[6px]">
              {FILTERS.map((entry) => {
                const active = filter === entry.id
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setFilter(entry.id)}
                    aria-pressed={active}
                    className={`flex h-[30px] shrink-0 cursor-pointer items-center rounded-[var(--radius-pill)] px-[12px] text-sm/[var(--leading-snug)] whitespace-nowrap transition-colors duration-200 ${
                      active
                        ? 'bg-brand-50 font-medium text-grey-950'
                        : 'text-grey-500 hover:bg-grey-50 hover:text-grey-950'
                    }`}
                  >
                    {t(entry.labelKey)}
                  </button>
                )
              })}
            </div>
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto px-[6px] pb-[12px]">
            {visible.map((agent) => {
              const name = agentName(agent, t)
              const selected = agent.id === selectedAgentId
              const running = agent.status === 'running'
              return (
                <li key={agent.id}>
                  <button
                    type="button"
                    onClick={() => onSelectAgent?.(agent)}
                    aria-current={selected || undefined}
                    className={`flex w-full cursor-pointer items-center rounded-[var(--radius-control)] px-[10px] py-[10px] text-left transition-colors duration-200 hover:bg-grey-50 ${
                      selected ? 'bg-brand-50' : ''
                    }`}
                  >
                    {/* The name, and nothing else. This list is for picking who
                        does the work; when each run is due is the Scheduled
                        surface's job, and a column of times here made every row
                        carry a fact nobody was choosing on. Running still reads
                        from the weight. */}
                    <span
                      className={`min-w-0 flex-1 truncate text-sm/[var(--leading-snug)] ${
                        running ? 'font-semibold text-grey-950' : 'font-medium text-grey-900'
                      }`}
                    >
                      {name}
                    </span>
                  </button>
                </li>
              )
            })}

            {visible.length === 0 ? (
              <li className="px-[16px] py-[16px] text-sm/[var(--leading-relaxed)] text-grey-500">
                {query.trim()
                  ? t('agents.rail.noMatches', { query: query.trim() })
                  : t('agents.rail.empty')}
              </li>
            ) : null}
          </ul>
        </>
      ) : (
        /* Collapsed: marks only. Enough to see that something is running
           without spending canvas on names nobody is reading yet. */
        <ul className="flex min-h-0 flex-1 flex-col items-center gap-[6px] overflow-y-auto py-[12px]">
          {roster.map((agent) => {
            const name = agentName(agent, t)
            const selected = agent.id === selectedAgentId
            return (
              <li key={agent.id}>
                <button
                  type="button"
                  onClick={() => onSelectAgent?.(agent)}
                  aria-current={selected || undefined}
                  aria-label={
                    agent.status
                      ? `${name} — ${t(`agents.status.${agent.status}`)}`
                      : t('agents.rail.talkTo', { name })
                  }
                  title={name}
                  className={`flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-solid transition-colors duration-200 ${
                    selected
                      ? 'border-rule-strong bg-brand-50'
                      : 'border-transparent hover:border-rule hover:bg-grey-50'
                  }`}
                >
                  <AgentAvatar agent={agent} name={name} size="sm" />
                </button>
              </li>
            )
          })}

          <li className="mt-[2px]">
            <button
              type="button"
              onClick={onCreateAgent}
              aria-label={t('agents.rail.newAgent')}
              title={t('agents.rail.newAgent')}
              className="flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-dashed border-grey-200 text-grey-500 transition-colors duration-200 hover:border-rule-strong hover:text-grey-950"
            >
              <TintIcon src={iconPlus} size={16} />
            </button>
          </li>
        </ul>
      )}

      {/* Live count, so the collapsed rail still answers "is anything running". */}
      {runningCount > 0 ? (
        <p className="sr-only" role="status" aria-live="polite">
          {t('agents.status.running')}: {runningCount}
        </p>
      ) : null}
    </aside>
  )
}
