import { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { LeftNav } from '../components/layout/LeftNav'
import { Meter } from '../components/admin/Meter'
import { OrgUsage } from '../components/admin/OrgUsage'
import { BuddyFace } from '../components/buddy'
import { format } from '../lib/adminUsage'
import { days, tokenRows, usage } from '../lib/myUsage'

/** A card on the summary row: a question, its answer, and one line of why. */
function Stat({ label, value, foot }: { label: string; value: React.ReactNode; foot: string }) {
  return (
    <section className="flex flex-col gap-[8px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[20px]">
      <h3 className="text-sm/[var(--leading-snug)] text-grey-600">{label}</h3>
      <p className="figures text-[28px]/[var(--leading-tight)] font-medium text-grey-950">{value}</p>
      <p className="text-xs/[var(--leading-snug)] text-grey-500">{foot}</p>
    </section>
  )
}

/**
 * Tokens per day. One series, so one ink and no legend — the heading names it.
 * Every day keeps its slot, an idle day as a hairline stub, so a quiet week
 * reads as quiet rather than as a chart with missing columns.
 */
function DailyChart() {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...days.map((d) => d.tokens), 1)

  return (
    <div className="flex h-[200px] items-end gap-[12px] border-b border-solid border-rule px-[4px]">
      {days.map((d, i) => {
        const pct = (d.tokens / max) * 100
        const on = hover === i
        return (
          <div
            key={d.date}
            tabIndex={0}
            aria-label={`${d.date}: ${format(d.tokens)} tokens`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="relative flex h-full flex-1 cursor-default flex-col items-center justify-end rounded-t-[var(--radius-xs)] outline-none hover:bg-grey-50 focus-visible:bg-grey-50"
          >
            {on && (
              <div className="pointer-events-none absolute bottom-[calc(100%+8px)] z-10 rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] py-[8px] whitespace-nowrap shadow-[var(--shadow-lifted)]">
                <p className="text-xs/[var(--leading-snug)] text-grey-500">{d.date}</p>
                <p className="figures text-sm/[var(--leading-snug)] font-medium text-grey-950">{format(d.tokens)} tokens</p>
              </div>
            )}
            {d.tokens > 0 && (
              <span className="figures mb-[6px] text-xs/[var(--leading-snug)] text-grey-600">{format(d.tokens)}</span>
            )}
            <div
              className={`w-full max-w-[56px] rounded-t-[4px] ${d.tokens > 0 ? 'bg-grey-900' : 'bg-grey-100'}`}
              style={{ height: d.tokens > 0 ? `max(4px, calc(${pct}% - 28px))` : 2 }}
            />
          </div>
        )
      })}
    </div>
  )
}

/**
 * Personal tab — what the member has spent and what they have left.
 *
 * The old screen led with eight token tiles. Tokens are how the model counts;
 * credits and limits are what decide whether the member can keep working, so
 * those come first and the token breakdown becomes one table at the foot.
 */
function PersonalUsage() {
  const total = tokenRows.reduce((sum, r) => sum + r.tokens, 0)
  const left = usage.credits.allowance - usage.credits.used

  return (
    <div className="flex flex-col gap-[32px]">
            <div className="flex items-center justify-between gap-[24px]">
              <p className="text-sm/[var(--leading-snug)] text-grey-500">Your AI use · {usage.seat} seat</p>
              <div className="flex h-[40px] items-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface">
                <button type="button" aria-label="Previous week" className="flex size-[38px] cursor-pointer items-center justify-center text-grey-600 hover:text-grey-950">
                  <ChevronLeft size={16} aria-hidden />
                </button>
                <span className="figures px-[4px] text-sm/[var(--leading-snug)] font-medium text-grey-900">{usage.week}</span>
                <button type="button" aria-label="Next week" disabled className="flex size-[38px] cursor-not-allowed items-center justify-center text-grey-200">
                  <ChevronRight size={16} aria-hidden />
                </button>
              </div>
            </div>

            {/* What is left: the two numbers that decide whether the member can
                keep working. The cycle, not the week, governs these, so each
                card says its own period. */}
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-[16px]">
              <section className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[24px]">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm/[var(--leading-snug)] text-grey-600">AI credits this cycle</h2>
                  <span className="text-xs/[var(--leading-snug)] text-grey-500">{usage.credits.cycle}</span>
                </div>
                <p className="figures text-grey-950">
                  <span className="text-[36px]/[var(--leading-tight)] font-medium">{format(left)}</span>
                  <span className="text-sm text-grey-500"> credits left</span>
                </p>
                <Meter value={usage.credits.used} max={usage.credits.allowance} label="AI credits used this cycle" />
                <div className="figures flex justify-between text-xs/[var(--leading-snug)] text-grey-500">
                  <span>{format(usage.credits.used)} of {format(usage.credits.allowance)} used</span>
                  <span>Resets in {usage.credits.daysToReset} days</span>
                </div>
              </section>

              <section className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[24px]">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm/[var(--leading-snug)] text-grey-600">Today's limit</h2>
                  <span className="text-xs/[var(--leading-snug)] text-grey-500">Daily</span>
                </div>
                <p className="figures text-grey-950">
                  <span className="text-[36px]/[var(--leading-tight)] font-medium">{usage.daily.usedPct}%</span>
                  <span className="text-sm text-grey-500"> used</span>
                </p>
                <Meter value={usage.daily.usedPct} max={100} pct={false} label="Today's limit used" />
                <p className="text-xs/[var(--leading-snug)] text-grey-500">Resets {usage.daily.resetsAt}</p>
              </section>
            </div>

            <section aria-labelledby="week-heading" className="flex flex-col gap-[16px]">
              <h2 id="week-heading" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
                This week
              </h2>
              <div className="grid grid-cols-3 gap-[16px]">
                <Stat label="Turns" value={usage.turns} foot="Messages you sent to Buddy and your agents" />
                <Stat label="Active days" value={<>{usage.activeDays}<span className="text-sm font-normal text-grey-500"> / 7</span></>} foot="Days with at least one turn" />
                <Stat label="Tokens" value={format(total)} foot={`${format(Math.round(total / usage.turns))} avg per turn`} />
              </div>

              <div className="flex flex-col gap-[20px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[24px]">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm/[var(--leading-snug)] font-medium text-grey-950">Tokens per day</h3>
                  <span className="text-xs/[var(--leading-snug)] text-grey-500">{usage.week}</span>
                </div>
                <DailyChart />
                <div className="flex gap-[12px] px-[4px]">
                  {days.map((d) => (
                    <span key={d.date} className="flex-1 text-center text-xs/[var(--leading-snug)] text-grey-500">{d.label}</span>
                  ))}
                </div>
              </div>
            </section>

            {/* The model's own accounting, for anyone who wants it — one table
                instead of eight tiles, so the types can be compared at a glance. */}
            <section aria-labelledby="tokens-heading" className="flex flex-col gap-[16px]">
              <h2 id="tokens-heading" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
                Token breakdown
              </h2>
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="text-xs/[var(--leading-snug)] text-grey-500">
                      <th scope="col" className="px-[20px] py-[12px] font-medium">Type</th>
                      <th scope="col" className="w-[280px] px-[12px] py-[12px] font-medium">Share</th>
                      <th scope="col" className="w-[140px] px-[12px] py-[12px] text-right font-medium">Tokens</th>
                      <th scope="col" className="w-[160px] px-[20px] py-[12px] text-right font-medium">Avg per turn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tokenRows.map((r) => (
                      <tr key={r.label} className="border-t border-solid border-rule">
                        <td className="px-[20px] py-[12px]">
                          <span className="block text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{r.label}</span>
                          <span className="block text-xs/[var(--leading-snug)] text-grey-500">{r.hint}</span>
                        </td>
                        <td className="px-[12px] py-[12px]">
                          <div className="flex items-center gap-[10px]">
                            <Meter value={r.tokens} max={total} pct={false} label={`${r.label} share of tokens`} />
                            <span className="figures w-[40px] shrink-0 text-right text-xs text-grey-500">
                              {Math.round((r.tokens / total) * 100)}%
                            </span>
                          </div>
                        </td>
                        <td className={`figures px-[12px] py-[12px] text-right text-sm ${r.tokens ? 'text-grey-900' : 'text-grey-500'}`}>{format(r.tokens)}</td>
                        <td className="figures px-[20px] py-[12px] text-right text-sm text-grey-600">{format(r.avg)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-solid border-rule-strong bg-grey-50">
                      <td className="px-[20px] py-[12px] text-sm font-medium text-grey-950">Total</td>
                      <td />
                      <td className="figures px-[12px] py-[12px] text-right text-sm font-medium text-grey-950">{format(total)}</td>
                      <td className="figures px-[20px] py-[12px] text-right text-sm text-grey-600">{format(Math.round(total / usage.turns))}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
    </div>
  )
}

type Tab = 'personal' | 'organization'

/**
 * Usage — one screen, two views. Personal is every member's own meter;
 * Organization is the admin's usage management, shown only to admins.
 */
export function Usage({ userName, isAdmin = true }: { userName: string; isAdmin?: boolean }) {
  const [tab, setTab] = useState<Tab>(isAdmin ? 'organization' : 'personal')
  const [notice, setNotice] = useState(usage.appsConnected === 0)

  return (
    <div className="min-h-screen w-full overflow-x-auto bg-canvas">
      <div className="grid h-screen min-h-[600px] w-full min-w-[1200px] grid-cols-[248px_minmax(0,1fr)]">
        <LeftNav userName={userName} current={null} />

        <main className="overflow-y-auto">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-[24px] px-[40px] pt-[40px] pb-[64px]">
            <header className="flex items-end justify-between gap-[24px]">
              <div className="flex items-center gap-[12px]">
                <h1 className="display text-grey-950">Usage</h1>
                <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">
                  Beta
                </span>
              </div>
              {/* The workspace whose usage this is. */}
              <button
                type="button"
                className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[16px] text-sm font-medium text-grey-900 hover:bg-grey-50"
              >
                {usage.workspace}
                <ChevronDown size={16} aria-hidden />
              </button>
            </header>

            {/* Buddy says why the numbers are thin. Its voice, so its face —
                and dismissible, because it is advice rather than a state. */}
            {notice && (
              <div className="flex items-center gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-brand-50 py-[12px] pr-[12px] pl-[16px]">
                <BuddyFace mood="idle" size="sm" />
                <p className="flex-1 text-sm/[var(--leading-snug)] text-grey-900">
                  <span className="font-medium">No apps are connected yet.</span> Connect your apps so I can track
                  usage across them and show which agents save you the most time.
                </p>
                <button
                  type="button"
                  className="h-[32px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 bg-surface px-[14px] text-sm font-medium text-grey-950 hover:bg-grey-50"
                >
                  Connect apps
                </button>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setNotice(false)}
                  className="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
                >
                  <X size={16} aria-hidden />
                </button>
              </div>
            )}

            {isAdmin && (
              <div role="tablist" aria-label="Usage view" className="flex w-fit gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface p-[4px]">
                {(['personal', 'organization'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={`h-[34px] cursor-pointer rounded-[var(--radius-pill)] px-[18px] text-sm font-medium transition-colors ${
                      tab === id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
                    }`}
                  >
                    {id === 'personal' ? 'Personal' : 'Organization'}
                  </button>
                ))}
              </div>
            )}

            <div role="tabpanel">{tab === 'personal' ? <PersonalUsage /> : <OrgUsage />}</div>
          </div>
        </main>
      </div>
    </div>
  )
}
