import { ChevronRight } from 'lucide-react'
import { FloatingBuddy } from './FloatingBuddy'
import { ChatComposer } from '../chat/ChatComposer'
import { ring } from '../chat/Menu'
import { Greeting } from './Greeting'
import { TintIcon } from '../ui/Icon'
import iconIncognito from '../../assets/icons/incognito.svg'
import { AGENT_TEMPLATES, type AgentTemplate } from '../../lib/agentTemplates'
import type { ChatAgent, Project } from '../../lib/agentChat'

/**
 * Home (Figma 8988:198415, drawn at 1920): Buddy and what it can do, the
 * greeting, one box to start from, and ready-made agents. The design's own side
 * navigation is replaced by the app's sidebar, so everything is set for the
 * 1160px left beside it at 1440 and gives way gracefully below that.
 */
export function AgentHome({
  userName,
  agents,
  agent,
  onAgent,
  projects,
  project,
  onProject,
  models,
  incognito,
  draft,
  buddyAway,
  onSend,
  onTemplate,
}: {
  userName: string
  agents: ChatAgent[]
  /** Who the box is addressed to; nobody means Buddy, who builds an agent for the job. */
  agent?: ChatAgent
  onAgent: (id: string | undefined) => void
  projects: Project[]
  project?: Project
  onProject: (id: string | undefined) => void
  models: string[]
  incognito: boolean
  /** Buddy is on the sidebar's work cards, so not here. */
  buddyAway: boolean
  /** Put in the box ready to send, from Create agent. */
  draft?: { text: string; n: number }
  onSend: (text: string) => void
  onTemplate: (template: AgentTemplate) => void
}) {
  const name = agent?.name.split(' - ')[0]
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]">
        <div className="mx-auto my-auto flex w-full max-w-[1000px] flex-col px-[16px] pt-[8px] pb-[24px] @xl/main:px-[32px] @4xl/main:px-[40px]">
          <FloatingBuddy message="Create any agent that works for you just by telling me." elsewhere={buddyAway} />

          <div className="mx-auto mt-[16px] flex w-full max-w-[672px] flex-col @xl/main:mt-[28px]">
            <div className="flex justify-center text-center [&_.display]:text-[length:var(--text-greeting)]/[1.5]! [&_.display]:whitespace-normal">
              <Greeting name={userName} />
            </div>
            <div className="mt-[24px]">
              <ChatComposer
                recipient={name ?? 'Buddy'}
                models={models}
                defaultModel={agent?.model}
                agents={agents}
                agent={agent}
                onAgent={onAgent}
                projects={projects}
                project={project}
                onProject={onProject}
                placeholder={name ? `Write to ${name}` : 'Describe the job and I’ll build the agent'}
                lifted
                draft={draft}
                onSend={onSend}
              />
              {/* Room is always kept, so switching incognito on moves nothing. */}
              <p role="status" className="mt-[12px] flex h-[20px] items-center justify-center gap-[6px] text-center text-xs text-grey-600">
                {incognito && (
                  <>
                    <TintIcon src={iconIncognito} size={14} />
                    Incognito is on. This chat won’t be saved in your history.
                  </>
                )}
              </p>
            </div>
          </div>

          <section aria-labelledby="agents-for-you" className="mt-[24px] @xl/main:mt-[32px]">
            <div className="flex items-center justify-between gap-[12px]">
              <h2 id="agents-for-you" className="text-sm/[var(--leading-snug)] font-medium text-grey-950">
                Agents for you
              </h2>
              <button type="button" className={`-mr-[8px] flex h-[32px] shrink-0 cursor-pointer items-center gap-[2px] rounded-[var(--radius-xs)] pr-[4px] pl-[8px] text-xs font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
                View all agents
                <ChevronRight size={14} strokeWidth={1.6} aria-hidden />
              </button>
            </div>
            <ul className="mt-[8px] grid grid-cols-1 gap-[12px] @xl/main:grid-cols-2 @3xl/main:grid-cols-3">
              {AGENT_TEMPLATES.map((t) => (
                <li key={t.id}>
                  <TemplateCard template={t} onOpen={() => onTemplate(t)} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <p className="shrink-0 px-[40px] py-[12px] text-center text-xs/[var(--leading-snug)] text-grey-500">Klax can make mistakes. Check important info.</p>
    </div>
  )
}

/** A ready-made agent: what it is called, what it does, the apps it uses and who made it. */
function TemplateCard({ template: t, onOpen }: { template: AgentTemplate; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`${t.name}. ${t.about}. By ${t.by}. Start a chat`} className={`flex h-full w-full cursor-pointer flex-col rounded-[var(--radius-card)] border border-solid border-transparent bg-grey-50 p-[14px] text-left transition-[background-color,border-color,box-shadow] duration-200 hover:border-rule hover:bg-surface hover:shadow-[var(--shadow-lifted)] ${ring}`}>
      <span className="flex items-start gap-[12px]">
        <span aria-hidden className="flex size-[32px] shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-surface text-sm font-medium text-grey-950">
          {t.name[0]}
        </span>
        <span className="flex min-w-0 flex-col gap-[2px]">
          <span className="truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">{t.name}</span>
          <span className="line-clamp-2 min-h-[37px] text-[length:calc(var(--text-sm)-1px)]/[var(--leading-snug)] text-grey-600 max-[559px]:min-h-[34px] max-[559px]:text-xs/[var(--leading-snug)]">{t.about}</span>
        </span>
      </span>
      <span aria-hidden className="my-[12px] h-px w-full bg-rule" />
      <span className="flex items-center justify-between gap-[12px]">
        <span className="flex items-center">
          {t.apps.map((a, i) => (
            <span key={a.name} title={a.name} style={{ zIndex: t.apps.length - i }} className="relative -ml-[8px] flex size-[28px] items-center justify-center rounded-[var(--radius-xs)] border border-solid border-rule bg-surface first:ml-0">
              <img src={a.src} alt="" className="size-[16px] object-contain" />
            </span>
          ))}
        </span>
        <span className="text-xs text-grey-600">By {t.by}</span>
      </span>
    </button>
  )
}
