import { WorkspaceSwitcher } from '../scope'
import { useEffect, useState, type ReactNode } from 'react'
import { CreditCard, Download, Info, Plus } from 'lucide-react'
import { Meter } from '../../admin/Meter'
import { BuyCreditsDialog } from '../admin/CreditDialogs'
import { PlanCard } from '../teams/OtherTabs'
import { CreditAccessDialog } from '../teams/TeamDialogs'
import { CardDialog, DetailsDialog } from './BillingDialogs'
import { SeatsDialog } from './SeatsDialog'
import { hasBillingDetails } from './BillingForm'
import { pdfFromLines, saveFile } from '../../../lib/invoicePdf'
import { NEXT_BILL_DATE, PLAN_IDS, TEAM_PLANS, chf, costByPeriod, costLabel, num, seatPrice, unitOf, type Invoice, type PlanId } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'
import { accountInfo } from '../../../lib/account'

type Open = 'seats' | 'credits' | 'card' | 'details' | 'access' | null
type Show = 'all' | 'seats' | 'credits'
type Preview = 'all' | 'nocard' | 'nodetails' | 'none'

const outline = 'flex h-[38px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] border border-solid border-grey-200 bg-surface px-[16px] text-sm font-medium whitespace-nowrap text-grey-950 hover:bg-grey-50'
const solid = 'flex h-[38px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium whitespace-nowrap text-white hover:bg-grey-800'
const textLink = 'cursor-pointer text-sm font-medium whitespace-nowrap text-grey-950 underline underline-offset-2 hover:text-grey-600'

function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-[20px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:p-[24px]">
      <header className="flex flex-wrap items-center justify-between gap-[12px]">
        <h2 className="text-base/[var(--leading-snug)] font-medium text-grey-950">{title}</h2>
        {right}
      </header>
      {children}
    </section>
  )
}

/**
 * Admin Settings · Plans & Billing. Reads top to bottom as the questions an admin
 * brings: what will I pay and why, how many credits are left, which plans exist,
 * how is it paid, and where are the invoices.
 */
export function Billing({ team, onGoToTeams }: { team: TeamState; onGoToTeams: (tab: 'people') => void }) {
  const { seats, free, periods, setPeriods, pool, people, invoices, details, card, cardExpiry } = team
  const [open, setOpen] = useState<Open>(null)
  /** The plan the seats dialog opens on; none means the admin picks one. */
  const [seatsFor, setSeatsFor] = useState<PlanId | undefined>()
  const openSeats = (plan?: PlanId) => {
    setSeatsFor(plan)
    setOpen('seats')
  }
  const [show, setShow] = useState<Show>('all')
  const [everything, setEverything] = useState(false)
  const [toast, setToast] = useState('')

  /* For reviewing this design only: the page and Buy credits with nothing saved yet. */
  const [previewKey, setPreviewKey] = useState<Preview>('all')
  const [saved] = useState(() => ({ card: team.card, expiry: team.cardExpiry, details: team.details }))
  function preview(key: Preview) {
    setPreviewKey(key)
    const noCard = key === 'nocard' || key === 'none'
    const noDetails = key === 'nodetails' || key === 'none'
    team.setCard(noCard ? '' : saved.card)
    team.setCardExpiry(noCard ? '' : saved.expiry)
    team.setDetails(noDetails ? { company: '', address: '', vat: '', email: '' } : saved.details)
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const lines = PLAN_IDS.filter((id) => seats[id] > 0)
  /* A cancelled plan ends on the bill date, so it isn't on the next bill. */
  const billed = Object.fromEntries(PLAN_IDS.map((id) => [id, team.cancelled[id] ? 0 : seats[id]])) as typeof seats
  const { monthly, yearly } = costByPeriod(billed, periods)
  const bill = monthly + yearly
  const billUnit = monthly && yearly ? '' : yearly ? 'year' : 'month'
  const bought = PLAN_IDS.reduce((sum, id) => sum + seats[id], 0)
  const unused = PLAN_IDS.reduce((sum, id) => sum + Math.max(0, free[id]), 0)
  const used = people.reduce((sum, p) => sum + p.creditsUsed, 0)
  const withAccess = people.filter((p) => p.creditAccess).length

  const filtered = invoices.filter((i) => show === 'all' || i.kind === show)
  const rows = everything ? filtered : filtered.slice(0, 6)
  const pills: [Show, string][] = [['all', 'All'], ['seats', 'Seats'], ['credits', 'Credits']]
  const grid = 'grid grid-cols-[minmax(0,1fr)_auto_36px] items-center gap-x-[12px] gap-y-[2px] @2xl:grid-cols-[120px_minmax(0,1fr)_140px_110px_72px_36px] @2xl:gap-x-[16px]'

  function downloadInvoice(i: Invoice) {
    const pdf = pdfFromLines([
      { x: 56, y: 770, size: 22, text: 'Klax' },
      { x: 56, y: 730, size: 14, text: `Invoice ${i.id}` },
      { x: 56, y: 710, size: 11, text: `Date: ${i.date}` },
      { x: 56, y: 692, size: 11, text: `Status: ${i.status}` },
      { x: 56, y: 650, size: 11, text: 'Billed to' },
      { x: 56, y: 632, size: 11, text: details.company },
      { x: 56, y: 616, size: 11, text: details.address },
      { x: 56, y: 600, size: 11, text: `VAT: ${details.vat}` },
      { x: 56, y: 550, size: 11, text: i.what },
      { x: 440, y: 550, size: 11, text: chf(i.amount) },
      { x: 56, y: 520, size: 13, text: 'Total' },
      { x: 440, y: 520, size: 13, text: chf(i.amount) },
    ])
    saveFile(`${i.id}.pdf`, pdf, 'application/pdf')
    setToast(`${i.id} downloaded`)
  }

  function exportCsv() {
    const csv = ['Invoice,Date,Description,Amount (CHF),Status', ...filtered.map((i) => `${i.id},"${i.date}","${i.what}",${i.amount},${i.status}`)].join('\n')
    saveFile('klax-invoices.csv', csv, 'text/csv')
    setToast(`${filtered.length} invoices exported`)
  }

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-[32px] px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[4px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Plans & Billing</h1>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">See what you pay, change seats, add credits and download invoices.</p>
        </div>
        <WorkspaceSwitcher />
      </header>

      {/* For reviewing this design only. It isn't part of the product. */}
      <label className="-mt-[8px] flex flex-wrap items-center gap-x-[12px] gap-y-[6px] rounded-[var(--radius-control)] border border-dashed border-grey-400 px-[14px] py-[8px] text-sm text-grey-600">
        <Info size={15} aria-hidden />
        Design preview, not in the product. See this page as:
        <select
          value={previewKey}
          onChange={(e) => preview(e.target.value as Preview)}
          className="h-[32px] min-w-0 max-w-full cursor-pointer rounded-[var(--radius-xs)] border border-solid border-rule bg-surface px-[8px] text-sm text-grey-950"
        >
          <option value="all">Card and billing details saved</option>
          <option value="nocard">No card saved</option>
          <option value="nodetails">No billing details</option>
          <option value="none">Nothing saved yet</option>
        </select>
      </label>

      <div className="@container">
        <div className="grid grid-cols-1 gap-[16px] @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card title="Next bill" right={<button type="button" onClick={() => openSeats()} className={outline}>Manage seats</button>}>
            <div className="flex flex-col gap-[4px]">
              <p className="figures text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium text-grey-950">
                {chf(bill)} {billUnit && <span className="text-sm font-normal text-grey-500">/ {billUnit}</span>}
              </p>
              <p className="text-sm/[var(--leading-snug)] text-grey-600">
                {card ? `Charged on ${NEXT_BILL_DATE} to ${card}` : `Due on ${NEXT_BILL_DATE}. Add a card before then so your seats keep working.`}
              </p>
            </div>
            <ul className="figures flex flex-col gap-[10px] border-t border-solid border-rule pt-[16px] text-sm">
              {lines.map((id) => (
                <li key={id} className="flex flex-wrap justify-between gap-x-[16px]">
                  <span className="text-grey-600">
                    {TEAM_PLANS[id].name} · {seats[id]} {seats[id] === 1 ? 'seat' : 'seats'} × {chf(seatPrice(id, periods[id]))} / {unitOf(periods[id])}
                  </span>
                  {team.cancelled[id] ? (
                    <span className="text-alert">Cancelled, ends {NEXT_BILL_DATE}</span>
                  ) : (
                    <span className="text-grey-950">{chf(seatPrice(id, periods[id]) * seats[id])}</span>
                  )}
                </li>
              ))}
              {lines.length === 0 && <li className="text-grey-500">No seats bought yet.</li>}
            </ul>
            <div className="flex flex-col gap-[8px] border-t border-solid border-rule pt-[16px]">
              <p className="figures text-sm text-grey-950">
                {bought - unused} of {bought} {bought === 1 ? 'seat' : 'seats'} in use
              </p>
              {bought > 0 && <Meter value={bought - unused} max={bought} label={`${bought - unused} of ${bought} seats in use`} />}
              {unused > 0 && (
                <p className="figures flex flex-wrap items-center gap-x-[8px] text-sm/[var(--leading-snug)] text-grey-600">
                  {unused} unused {unused === 1 ? 'seat costs' : 'seats cost'} you {costLabel(free, periods)}.
                  <button type="button" onClick={() => onGoToTeams('people')} className={textLink}>
                    Give to someone
                  </button>
                </p>
              )}
            </div>
          </Card>

          <Card title="Credits">
            <div className="flex flex-col gap-[4px]">
              <p className="figures text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium text-grey-950">{num(pool)}</p>
              <p className="text-sm/[var(--leading-snug)] text-grey-600">Available to your workspace</p>
            </div>
            <dl className="figures flex flex-col gap-[10px] border-t border-solid border-rule pt-[16px] text-sm">
              <div className="flex justify-between gap-[12px]">
                <dt className="text-grey-600">People with access</dt>
                <dd className="text-grey-950">{num(withAccess)}</dd>
              </div>
              <div className="flex justify-between gap-[12px]">
                <dt className="text-grey-600">Used so far</dt>
                <dd className="text-grey-950">{num(used)}</dd>
              </div>
            </dl>
            <p className="text-sm/[var(--leading-snug)] text-grey-500">Paid once, not part of your seat bill. Credits never expire.</p>
            <div className="mt-auto flex flex-wrap gap-[8px]">
              <button type="button" onClick={() => setOpen('credits')} className={solid}>
                <Plus size={16} aria-hidden /> Buy credits
              </button>
              <button type="button" onClick={() => setOpen('access')} className={outline}>
                Manage access
              </button>
            </div>
          </Card>
        </div>
      </div>

      <section aria-labelledby="plans-h" className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex min-w-0 flex-col gap-[2px]">
            <h2 id="plans-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Plans</h2>
            <p className="text-sm/[var(--leading-snug)] text-grey-500">Each seat is for one person. You can mix plans across your team.</p>
          </div>
        </div>
        <div className="@container">
          <div className="grid auto-rows-fr grid-cols-1 gap-[16px] @3xl:grid-cols-3">
            {PLAN_IDS.map((id) => (
              <PlanCard key={id} id={id} bought={seats[id]} free={free[id]} billing={periods[id]} onBilling={(b) => setPeriods((all) => ({ ...all, [id]: b }))}>
                <button type="button" onClick={() => openSeats(id)} className={outline}>
                  {seats[id] ? 'Manage seats' : 'Buy seats'}
                </button>
              </PlanCard>
            ))}
          </div>
        </div>
      </section>

      <div className="@container">
        <div className="grid grid-cols-1 gap-[16px] @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card title="Payment method" right={<button type="button" onClick={() => setOpen('card')} className={outline}>{card ? 'Change' : 'Add card'}</button>}>
            <div className="flex items-center gap-[14px]">
              <span aria-hidden className={`flex size-[40px] shrink-0 items-center justify-center rounded-[var(--radius-control)] ${card ? 'bg-grey-50 text-grey-950' : 'border border-dashed border-grey-400 text-grey-500'}`}>
                <CreditCard size={18} strokeWidth={1.6} />
              </span>
              {card ? (
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{card}</span>
                  <span className="figures text-xs/[var(--leading-snug)] text-grey-500">Expires {cardExpiry}</span>
                </div>
              ) : (
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">No card saved</span>
                  <span className="text-xs/[var(--leading-snug)] text-grey-500">Add one now, or at checkout the first time you pay.</span>
                </div>
              )}
            </div>
          </Card>
          <Card title="Billing details" right={<button type="button" onClick={() => setOpen('details')} className={outline}>{hasBillingDetails(details) ? 'Edit' : 'Add details'}</button>}>
            {!hasBillingDetails(details) ? (
              <p className="text-sm/[var(--leading-snug)] text-grey-600">
                None yet. Your company name, address and invoice email go on every invoice. You'll be asked for them the first time you pay.
              </p>
            ) : (
            <dl className="flex flex-col gap-[10px] text-sm/[var(--leading-snug)]">
              {(
                [
                  ['Company', details.company],
                  ['Address', details.address],
                  ['VAT number', details.vat],
                  ['Invoices go to', details.email],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] gap-[12px]">
                  <dt className="text-grey-600">{k}</dt>
                  <dd className={`break-words ${v ? 'text-grey-950' : 'text-grey-500'}`}>{v || 'Not added'}</dd>
                </div>
              ))}
            </dl>
            )}
          </Card>
        </div>
      </div>

      <section aria-labelledby="invoices-h" className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <h2 id="invoices-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Invoices</h2>
          <div className="flex flex-wrap items-center gap-[6px]">
            <div role="radiogroup" aria-label="Show invoices" className="flex gap-[6px]">
              {pills.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={show === id}
                  onClick={() => setShow(id)}
                  className={`h-[36px] cursor-pointer rounded-[var(--radius-pill)] border border-solid px-[12px] text-sm ${show === id ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-600 hover:text-grey-950'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={exportCsv} className="flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] px-[12px] text-sm font-medium text-grey-900 hover:bg-grey-100">
              <Download size={15} aria-hidden /> Export CSV
            </button>
          </div>
        </div>

        <div className="@container rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
          <div className={`${grid} hidden rounded-t-[var(--radius-card)] border-b border-solid border-rule bg-grey-50 px-[16px] py-[12px] text-sm font-medium text-grey-600 @2xl:grid`}>
            <span>Date</span>
            <span>Description</span>
            <span>Invoice</span>
            <span className="text-right">Amount</span>
            <span>Status</span>
            <span />
          </div>
          {rows.map((i) => (
            <div key={i.id} className={`${grid} border-b border-solid border-rule px-[16px] py-[12px] last:rounded-b-[var(--radius-card)] last:border-b-0`}>
              <span className="figures col-start-1 row-start-2 text-xs text-grey-500 @2xl:col-auto @2xl:row-auto @2xl:text-sm @2xl:text-grey-600">{i.date}</span>
              <span className="col-start-1 row-start-1 truncate text-sm/[var(--leading-relaxed)] text-grey-950 @2xl:col-auto @2xl:row-auto">{i.what}</span>
              <span className="figures hidden text-sm text-grey-600 @2xl:block">{i.id}</span>
              <span className="figures col-start-2 row-start-1 text-right text-sm text-grey-950 @2xl:col-auto @2xl:row-auto">{chf(i.amount)}</span>
              <span className="col-start-2 row-start-2 justify-self-end @2xl:col-auto @2xl:row-auto @2xl:justify-self-start">
                <span className="inline-flex rounded-[var(--radius-pill)] bg-success-tint px-[10px] py-[2px] text-xs font-medium text-success">{i.status}</span>
              </span>
              <button
                type="button"
                aria-label={`Download invoice ${i.id}`}
                title="Download PDF"
                onClick={() => downloadInvoice(i)}
                className="col-start-3 row-span-2 row-start-1 flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-600 hover:bg-grey-100 hover:text-grey-950 @2xl:col-auto @2xl:row-auto @2xl:row-span-1"
              >
                <Download size={16} aria-hidden />
              </button>
            </div>
          ))}
        </div>
        {filtered.length > 6 && (
          <button type="button" onClick={() => setEverything(!everything)} className="h-[38px] cursor-pointer self-center rounded-[var(--radius-pill)] px-[16px] text-sm font-medium text-grey-900 hover:bg-grey-100">
            {everything ? 'Show fewer' : `Show all ${filtered.length}`}
          </button>
        )}
      </section>

      {open === 'seats' && (
        <SeatsDialog
          team={team}
          plan={seatsFor}
          onClose={() => setOpen(null)}
          onDone={(_, message) => {
            setToast(message)
            setOpen(null)
          }}
        />
      )}
      {open === 'access' && (
        <CreditAccessDialog
          people={people}
          pool={pool}
          onClose={() => setOpen(null)}
          onSave={(ids) => {
            team.setPeople((list) => list.map((p) => (p.active ? { ...p, creditAccess: ids.includes(p.id) } : p)))
            team.closeRequests(ids, 'Given credit access')
            setToast(`${ids.length} ${ids.length === 1 ? 'person' : 'people'} can use shared credits`)
            setOpen(null)
          }}
        />
      )}
      {open === 'credits' && (
        <BuyCreditsDialog
          pool={pool}
          card={card}
          cardExpiry={cardExpiry}
          details={details}
          contact={accountInfo.name}
          onClose={() => setOpen(null)}
          onBuy={(credits, price, saved) => {
            if (saved) team.setDetails(saved)
            team.buyCredits(credits, price)
            setToast(`${num(credits)} credits added. Invoice ready below.`)
            setOpen(null)
          }}
        />
      )}
      {open === 'card' && (
        <CardDialog
          onClose={() => setOpen(null)}
          onSave={(nextCard, expiry) => {
            team.setCard(nextCard)
            team.setCardExpiry(expiry)
            setToast('Payment method updated')
            setOpen(null)
          }}
        />
      )}
      {open === 'details' && (
        <DetailsDialog
          details={details}
          onClose={() => setOpen(null)}
          onSave={(next) => {
            team.setDetails(next)
            setToast('Billing details updated')
            setOpen(null)
          }}
        />
      )}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[24px] left-1/2 z-[60] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && <p className="rounded-[var(--radius-pill)] bg-grey-950 px-[18px] py-[10px] text-sm text-white shadow-[var(--shadow-lifted)]">{toast}</p>}
      </div>
    </div>
  )
}
