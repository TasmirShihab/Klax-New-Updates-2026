import type { ReactNode, RefObject } from 'react'
import {
  ArrowUp,
  Bell,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderOpenDot,
  Mic,
  MoreHorizontal,
  Plus,
  Puzzle,
  Repeat,
  Search,
  SlidersHorizontal,
  SquarePlus,
} from 'lucide-react'
import { IconRail } from './IconRail'
import { BuddyFace } from '../buddy'
import logo from '../../assets/img/logo-klax.svg'

/**
 * The live dashboard (app.klax-ai.com) redrawn at 1440: icon rail, agents
 * panel, and the home surface. It is the backdrop the profile menu and the
 * Settings window open over, so it is drawn faithfully but stays inert.
 */
export function DashboardShell({
  firstName,
  avatarRef,
  menuOpen,
  bellDot = false,
  onAvatar,
  onSettings,
  children,
}: {
  firstName: string
  avatarRef: RefObject<HTMLButtonElement | null>
  menuOpen: boolean
  /** Unread notifications — an admin's waiting requests. */
  bellDot?: boolean
  onAvatar: () => void
  onSettings: () => void
  children?: ReactNode
}) {
  return (
    <div className="relative h-screen min-h-[760px] w-full min-w-[1200px] overflow-hidden bg-canvas">
      <div className="grid h-full grid-cols-[60px_300px_minmax(0,1fr)]">
        <IconRail active="home" avatarRef={avatarRef} menuOpen={menuOpen} onAvatar={onAvatar} onSettings={onSettings} />

        {/* Agents panel */}
        <aside className="flex flex-col justify-between border-r border-solid border-rule bg-canvas px-[12px] py-[16px]">
          <div className="flex flex-col gap-[12px]">
            <div className="flex items-center justify-between px-[6px]">
              <img src={logo} alt="Klax" className="h-[32px] w-[70px]" />
              <span className="relative">
                <Bell size={20} strokeWidth={1.6} className="text-grey-600" aria-hidden />
                {bellDot && <span aria-label="New notifications" className="absolute -top-[2px] -right-[1px] size-[8px] rounded-[var(--radius-pill)] border-2 border-solid border-canvas bg-alert" />}
              </span>
            </div>
            <div className="flex h-[40px] items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-sm text-grey-500">
              <Search size={16} aria-hidden /> Search
            </div>
            <div className="flex h-[38px] items-center justify-center gap-[8px] rounded-[var(--radius-control)] bg-grey-50 text-sm text-grey-900">
              <SquarePlus size={17} strokeWidth={1.6} aria-hidden /> Create agent
            </div>
            <div className="flex items-center justify-between px-[6px] pt-[4px]">
              <span className="flex items-center gap-[10px] text-sm font-medium text-grey-950">
                <BuddyFace mood="idle" size="sm" /> Buddy
              </span>
              <ChevronDown size={16} className="text-grey-500" aria-hidden />
            </div>
            <p className="truncate pl-[38px] text-sm text-grey-600">Outreach assistant created that…</p>
            <div className="border-t border-solid border-rule pt-[10px]">
              <div className="flex items-center justify-between px-[6px] pb-[8px] text-xs text-grey-500">
                Agents <MoreHorizontal size={16} aria-hidden />
              </div>
              {[
                ['Scout', ['Prepare thoughtful outreach', 'General assistance needed']],
                ['Invoice chaser', []],
                ['Sales manager', []],
              ].map(([name, subs]) => (
                <div key={name as string} className="flex flex-col gap-[6px] py-[6px]">
                  <span className="flex items-center justify-between px-[6px] text-sm text-grey-950">
                    <span className="flex items-center gap-[10px]">
                      <span aria-hidden className="flex size-[24px] items-center justify-center rounded-[var(--radius-xs)] bg-grey-50 text-xs font-medium text-grey-950">
                        {(name as string)[0]}
                      </span>
                      {name as string}
                    </span>
                    {(subs as string[]).length === 0 && <ChevronDown size={16} className="text-grey-500" aria-hidden />}
                  </span>
                  {(subs as string[]).map((s) => (
                    <span key={s} className="truncate pl-[40px] text-sm text-grey-600">{s}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-[4px] border-t border-solid border-rule pt-[10px]">
            {[
              ['Skill', FileText],
              ['Routines', Repeat],
              ['Plugin', Puzzle],
            ].map(([label, Glyph]) => {
              const I = Glyph as typeof FileText
              return (
                <span key={label as string} className="flex h-[34px] items-center gap-[10px] px-[8px] text-sm text-grey-900">
                  <I size={17} strokeWidth={1.6} aria-hidden /> {label as string}
                </span>
              )
            })}
          </div>
        </aside>

        {/* Home surface */}
        <main className="relative flex flex-col items-center overflow-hidden px-[48px] pt-[96px]">
          <div className="flex w-full max-w-[760px] flex-col items-center">
            <div className="flex items-center gap-[16px] self-start pl-[24px]">
              <BuddyFace mood="idle" size="md" />
              <p className="rounded-[var(--radius-card)] border border-solid border-rule bg-brand-50 px-[16px] py-[10px] text-sm text-grey-950">
                Create any agent that works for you just by telling me..
              </p>
            </div>
            <h1 className="display mt-[28px] text-grey-950">Afternoon, {firstName}!</h1>
            <p className="mt-[8px] text-sm text-grey-600">Create your own super agent</p>

            <div className="mt-[36px] w-full max-w-[640px]">
              <div className="mx-[12px] flex h-[40px] items-center gap-[8px] rounded-t-[var(--radius-card)] bg-grey-50 px-[14px] text-sm text-grey-600">
                <FolderOpenDot size={16} strokeWidth={1.6} aria-hidden /> Choose Project
              </div>
              <div className="rounded-[var(--radius-composer)] border border-solid border-rule bg-surface">
                <p className="px-[16px] pt-[14px] pb-[28px] text-sm text-grey-500">Describe the job and I'll build the agent</p>
                <div className="flex items-center justify-between border-t border-solid border-grey-100 px-[12px] py-[10px] text-grey-600">
                  <span className="flex gap-[14px]"><Plus size={18} aria-hidden /><SlidersHorizontal size={18} aria-hidden /></span>
                  <span className="flex items-center gap-[14px] text-sm">
                    Gpt image 2.0 <ChevronDown size={14} aria-hidden /> <Mic size={18} aria-hidden />
                    <span className="flex size-[30px] items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-grey-950"><ArrowUp size={16} aria-hidden /></span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto mb-[56px] w-full max-w-[880px]">
            <div className="mb-[14px] flex items-center justify-between text-sm">
              <span className="font-medium text-grey-950">Agents for you</span>
              <span className="flex items-center gap-[4px] font-medium text-grey-950">View all agents <ChevronRight size={16} aria-hidden /></span>
            </div>
            <div className="grid grid-cols-3 gap-[12px]">
              {['Knowledge Hub', 'Automation', 'Performance'].map((n) => (
                <div key={n} className="rounded-[var(--radius-card)] bg-grey-50 p-[14px]">
                  <p className="text-sm font-medium text-grey-950">{n}</p>
                  <p className="truncate text-xs text-grey-600">Helps with learning materials, explanations…</p>
                  <p className="mt-[14px] text-right text-xs text-grey-500">By Klax</p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
      {children}
    </div>
  )
}
