import { CreditCard, Download } from 'lucide-react'
import { PLANS, formatCredits, type PlanId } from '../../../lib/plans'
import { monthlyBill, orgInfo } from '../../../lib/org'

/** Past charges: monthly package bills and one-off credit packs, newest first. */
const INVOICES = [
  { date: 'Oct 21, 2026', what: 'Credits · 1,000', amount: 100 },
  { date: 'Oct 1, 2026', what: 'Packages · October', amount: 889 },
  { date: 'Sep 12, 2026', what: 'Credits · 5,000', amount: 450 },
  { date: 'Sep 1, 2026', what: 'Packages · September', amount: 790 },
  { date: 'Aug 1, 2026', what: 'Packages · August', amount: 741 },
]

const DETAILS = [
  ['Company', 'SELISE Digital Platforms AG'],
  ['Address', 'Hardturmstrasse 161, 8005 Zürich, Switzerland'],
  ['VAT number', 'CHE-123.456.789 MWST'],
  ['Invoices go to', 'finance@selise.ch'],
]

/**
 * Admin · Billing. What the next charge is and what it is made of, how it is
 * paid, who it is addressed to, and every past charge — packages monthly,
 * credits as they were bought.
 */
export function OrgBillingSection({ seats, onPackages }: { seats: Record<PlanId, number>; onPackages: () => void }) {
  const ids = (Object.keys(PLANS) as PlanId[]).filter((id) => seats[id] > 0)
  const total = monthlyBill(seats)

  return (
    <div className="flex flex-col gap-[32px]">
      <h2 className="pr-[40px] text-[22px]/[var(--leading-snug)] font-medium text-grey-950">Billing</h2>

      <section aria-labelledby="next-h" className="flex flex-col gap-[14px]">
        <div className="flex items-baseline justify-between">
          <h3 id="next-h" className="text-sm font-medium text-grey-950">Next bill</h3>
          <button type="button" onClick={onPackages} className="cursor-pointer text-sm text-grey-600 hover:text-grey-950">
            Change packages
          </button>
        </div>
        <div className="rounded-[var(--radius-card)] border border-solid border-rule">
          <div className="flex items-end justify-between px-[20px] pt-[18px] pb-[14px]">
            <div className="flex flex-col">
              <span className="figures text-[26px]/[var(--leading-tight)] font-medium text-grey-950">CHF {formatCredits(total)}</span>
              <span className="text-xs text-grey-500">
                Charged on {orgInfo.nextCharge} to {orgInfo.card}
              </span>
            </div>
            <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">Monthly</span>
          </div>
          <ul className="border-t border-solid border-rule px-[20px] py-[10px]">
            {ids.map((id) => (
              <li key={id} className="figures flex justify-between py-[6px] text-sm">
                <span className="text-grey-600">
                  {PLANS[id].name} × {seats[id]}
                </span>
                <span className="text-grey-900">CHF {formatCredits(PLANS[id].price * seats[id])}</span>
              </li>
            ))}
          </ul>
          <p className="border-t border-solid border-rule px-[20px] py-[12px] text-xs text-grey-500">
            Credit packs are charged once, when you buy them, and are not part of the monthly bill.
          </p>
        </div>
      </section>

      <section aria-labelledby="pay-h" className="flex flex-col gap-[14px]">
        <h3 id="pay-h" className="text-sm font-medium text-grey-950">Payment method</h3>
        <div className="flex items-center gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule px-[20px] py-[14px]">
          <span className="flex size-[36px] items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-grey-950">
            <CreditCard size={18} strokeWidth={1.6} aria-hidden />
          </span>
          <div className="flex flex-1 flex-col">
            <span className="text-sm font-medium text-grey-950">{orgInfo.card}</span>
            <span className="text-xs text-grey-500">Expires 08 / 2028</span>
          </div>
          <button type="button" className="h-[34px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-rule px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-50">
            Change
          </button>
        </div>
      </section>

      <section aria-labelledby="details-h" className="flex flex-col gap-[14px]">
        <div className="flex items-baseline justify-between">
          <h3 id="details-h" className="text-sm font-medium text-grey-950">Billing details</h3>
          <button type="button" className="cursor-pointer text-sm text-grey-600 hover:text-grey-950">
            Edit
          </button>
        </div>
        <dl className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
          {DETAILS.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[160px_minmax(0,1fr)] gap-[16px] px-[20px] py-[11px] text-sm">
              <dt className="text-grey-600">{k}</dt>
              <dd className="text-grey-950">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="inv-h" className="flex flex-col gap-[14px]">
        <h3 id="inv-h" className="text-sm font-medium text-grey-950">Invoices</h3>
        <ul className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
          {INVOICES.map((inv) => (
            <li key={inv.date + inv.what} className="grid grid-cols-[130px_minmax(0,1fr)_100px_64px_32px] items-center gap-[12px] px-[20px] py-[10px] text-sm">
              <span className="text-grey-600">{inv.date}</span>
              <span className="text-grey-950">{inv.what}</span>
              <span className="figures text-right text-grey-950">CHF {formatCredits(inv.amount)}</span>
              <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[8px] text-center text-xs text-grey-600">Paid</span>
              <button
                type="button"
                aria-label={`Download invoice from ${inv.date}`}
                className="flex size-[30px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
              >
                <Download size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
