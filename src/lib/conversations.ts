/**
 * What was said in each sample chat, and how each agent answers a new message.
 * UI fixtures, not product content: there is no backend. Scout's "Prepare
 * thoughtful outreach" is not here, because the page draws it in full. The
 * last agent line of each chat matches its `preview` in agentChat.ts, so the
 * sidebar, the history and the chat never disagree.
 */
export type Turn = {
  from: 'you' | 'agent'
  text: string[]
  list?: string[]
  /** After the list. */
  close?: string
  /** An agent this turn offers to open. */
  open?: string
  /** Files shared with it, by name. They are listed in the conversation's index. */
  files?: string[]
  /** Set when it is said: a sample turn is `<chat>:<n>`, a new one `live-<n>`. */
  id?: string
  /** Order across the whole conversation, for turns said since the page opened. */
  seq?: number
  /** Time it was said, for turns said since the page opened. */
  at?: string
  /** The turn this one answers, shown quoted above it. */
  replyTo?: string
  /** Quick answers the agent offers under it; choosing one says it. */
  choices?: string[]
}

const you = (...text: string[]): Turn => ({ from: 'you', text })
const agent = (text: string[], list?: string[], close?: string): Turn => ({ from: 'agent', text, list, close })
/** The same turn with files shared in it. */
const withFiles = (turn: Turn, ...files: string[]): Turn => ({ ...turn, files })

export const CONVERSATIONS: Record<string, Turn[]> = {
  /* Buddy */
  welcome: [
    agent(['Welcome to Klax! Let’s set up your first agent together.'], ['Tell me what takes up most of your week', 'I’ll suggest an agent for it', 'You check it and switch it on'], 'What would you like to hand over first?'),
  ],
  'outreach-idea': [
    you('I spend hours every week looking for new customers and writing to them.'),
    agent(['That’s a good one to hand over. An agent can find companies that fit, explain why, and draft a message for you to check.']),
    you('Great, set it up.'),
    { ...agent(['I created Scout for you. It could benefit from LinkedIn and Gmail access.', 'You’ll find Scout in your list of agents. It will ask before it sends anything.']), open: 'scout' },
  ],

  /* Scout */
  general: [you('Hi Scout, are you there?'), agent(['Sure — what would you like help with today?', 'I can look for companies, research one in depth, or draft a message to someone you have in mind.'])],
  leads: [
    you('Find fintech companies in Berlin that could need our product.'),
    withFiles(agent(
      ['24 companies found. Top 5 ranked by funding stage and hiring signals.'],
      ['Nordstern Pay — Series B, hiring 6 in sales', 'Ledgerlane — Series A, opened a Munich office', 'Kontovia — Series A, new head of partnerships', 'Fairfold — seed, growing fast in SME lending', 'Brückepay — Series B, entering Austria'],
      'Shall I research contacts at these five?',
    ), 'Berlin fintech leads.xlsx', 'Berlin fintech map.png'),
  ],
  'weekly-23': [withFiles(agent(['Routine run: 12 new leads added to the prospect sheet.', '7 are in Germany, 3 in Austria and 2 in Switzerland. Four match your ideal customer closely; I marked them in the sheet.']), 'Prospect sheet.xlsx')],
  nordic: [
    you('Write follow-ups for the Nordic SaaS companies that didn’t answer.'),
    withFiles(agent(['Drafted 8 follow-ups. Two prospects replied asking about pricing.'], ['Short and friendly, in your tone', 'Each mentions one thing from their website', 'Ready to send on Tuesday at 9:00'], 'Would you like to answer the two pricing questions yourself?'), 'Nordic follow-ups.docx'),
  ],
  enrich: [
    you('Who visited our website this week?'),
    agent(['Matched 31 visitors to companies; 6 fit your ideal customer profile.', 'Three of the six looked at the pricing page more than once. I’d start with those.']),
  ],
  competitors: [
    you('Give me a short list of payment competitors and what they do well.'),
    withFiles(agent(['Stripe, Adyen and Mollie lead on pricing transparency.'], ['Stripe: clearest documentation', 'Adyen: strongest with large retailers', 'Mollie: simplest to start for small shops']), 'Competitor comparison.pdf'),
  ],
  'weekly-16': [agent(['Routine run: 9 new leads added to the prospect sheet.', 'All nine are in Germany. Two were already in your CRM, so I skipped those.'])],
  events: [withFiles(you('Can you check who is going to Money20/20?'), 'Money20-20 agenda.pdf'), agent(['Money20/20 attendee list cross-checked against your target accounts.', '11 people from 8 of your target accounts are going. I added their names and roles to the sheet.'])],
  kickoff: [
    withFiles(you('Summarise what we want from Q3.'), 'Q3 planning board.jpg'),
    agent(['Goal: 40 discovery calls with fintechs in DACH by the end of Q3.'], ['Audience: heads of sales and partnerships', 'Tone: short, helpful, no pressure', 'Limit: 20 new contacts a day']),
  ],
  'pricing-pdf': [withFiles(you('Summarise the attached pricing PDF.'), 'Pricing 2026.pdf'), agent(['Three tiers; the enterprise tier adds SSO and an account manager.', 'The middle tier costs about twice the first one and removes the user limit.'])],

  /* Siera */
  partners: [
    you('Please get the 12 new reseller partners through onboarding.'),
    withFiles(agent(['I’ve made a checklist for each partner. Nine are on track and three haven’t replied.'], ['Contract signed: 12 of 12', 'Portal access: 10 of 12', 'Training booked: 9 of 12']), 'Partner checklist.xlsx'),
    agent(['Should I include partners who haven’t replied in the last 30 days?', 'I’ll keep checking replies while you decide.']),
  ],
  'partner-email': [you('Draft a welcome email for new partners.'), withFiles(agent(['Two versions drafted: a short note and a full onboarding pack.', 'The short note works for partners who already know us. I’d send the full pack to the four new ones.']), 'Partner welcome email.docx')],

  /* Invoice chaser */
  november: [you('Which November invoices have been paid?'), agent(['I’m going through the November invoices now.'])],
  overdue: [
    you('Follow up on everything that is more than 14 days overdue.'),
    withFiles(agent(['I found 6 invoices and wrote a reminder for each.', 'Four were sent this morning.']), 'Overdue invoices.xlsx'),
    agent(['Paused: the Gmail connection expired.', 'Two reminders are waiting. Reconnect Gmail and I’ll send them.']),
  ],
  'reminders-24': [agent(['Routine run: 3 payment reminders sent.', 'One customer answered that the payment is on its way, so I paused their reminders for 5 days.'])],

  /* Sales manager */
  pipeline: [
    you('How did the pipeline do this week?'),
    withFiles(agent(['Pipeline is up 12% week on week; 3 deals moved to negotiation.'], ['New this week: 7 deals', 'Won: 2 deals', 'No activity for 10 days: 4 deals'], 'Shall I remind the owners of the four quiet deals?'), 'Pipeline summary.pdf', 'Pipeline by stage.png'),
  ],
  'q3-sequence': [
    you('We need a sequence for the Berlin prospects.'),
    agent(['A four-step sequence for prospects Scout found in Berlin.'], ['Day 1: short introduction', 'Day 4: one customer example', 'Day 9: offer a 15-minute call', 'Day 16: friendly last note']),
  ],

  /* Contract reviewer */
  'nda-acme': [
    you('Prepare an NDA for Acme GmbH from our standard template.'),
    withFiles(agent(['The NDA for Acme is ready. Approve it and I’ll send it to their legal team.'], ['Term: 2 years', 'Governing law: Germany', 'Mutual, so it covers both sides'], 'Nothing goes out until you approve it.'), 'NDA Acme GmbH.docx'),
  ],
  'msa-review': [
    withFiles(you('Check the reseller MSA against our standard terms.'), 'Reseller MSA.pdf'),
    agent(['Two clauses differ from your standard terms; both are marked.'], ['Liability cap is 6 months of fees, not 12', 'Notice period is 30 days, not 60']),
  ],

  /* Social media */
  'linkedin-posts': [you('Draft next week’s LinkedIn posts from the Q3 case study.'), agent(['Drafting five posts from the Q3 case study.', 'I’ll keep each one under 150 words and end with a question.'])],

  /* Recruiter */
  shortlist: [
    you('Shortlist the best applicants for the product designer role.'),
    withFiles(agent(['Shortlist ready: 6 candidates, ranked by portfolio fit.'], ['3 with fintech experience', '2 who have led a design system', '1 career changer with a strong case study'], 'Shall I invite the top three to a first call?'), 'Designer shortlist.xlsx'),
  ],
  'job-post': [you('Post the product designer role.'), agent(['Posted on LinkedIn and the careers page.', '42 people have viewed it so far.'])],

  /* Meeting notes */
  standup: [you('Write up Monday’s stand-up.'), withFiles(agent(['Notes and 4 action items sent to the team.'], ['Ship the onboarding fix by Wednesday', 'Book the partner training', 'Review Q3 numbers on Friday', 'Hire a second designer']), 'Stand-up notes 1 Dec.docx')],

  /* Support triage */
  'weekend-tickets': [you('Sort the tickets that came in over the weekend.'), agent(['14 tickets sorted; 2 escalated to engineering.'], ['Login problems: 5', 'Billing questions: 4', 'Feature requests: 3', 'Bugs, escalated: 2'])],
}

/** What Invoice chaser reports when it finishes the task it starts with. */
export const NOVEMBER_DONE = ['November is checked: 14 of 17 invoices are paid.', 'Three are still open, and one of them is more than 14 days overdue. Shall I write to that customer?']

/** Each agent's answers to a new message, in turn. */
export const REPLIES: Record<string, string[][]> = {
  /* Agents made here, which have no replies of their own. */
  default: [
    ['Got it. I’ll get started and report back here.'],
    ['Done. Have a look and tell me what to change.'],
  ],
  buddy: [
    ['Got it. Tell me a little more and I’ll suggest the right agent for it, or set one up with you.'],
    ['Good idea. I can add that to one of your agents, or create a new one. Which would you prefer?'],
  ],
  scout: [
    ['On it. I’ll start with companies that match your offer and come back with a ranked list.', 'Nothing goes out until you’ve approved it.'],
    ['Done. I’ve updated the list and moved the closest matches to the top. Want me to draft messages for the first five?'],
  ],
  siera: [
    ['Thanks. I’ve updated the checklist and will write to the partners this concerns.'],
    ['Noted. I’ll check in with them on Thursday and tell you who is ready.'],
  ],
  invoice: [
    ['Understood. I’ll check which invoices this affects and prepare the reminders for you to look at.'],
    ['Done. The reminders are ready, and I’ve left out customers who already promised a date.'],
  ],
  sales: [
    ['Looking at the numbers now. I’ll compare them with last week and point out what changed.'],
    ['Done. I’ve added it to this week’s summary and flagged the deals that need attention.'],
  ],  contracts: [
    ['Approved. I’m sending it to Acme’s legal team now.'],
    ['Done. Acme’s legal team has the NDA, and I’ll tell you when they sign.'],
  ],
}
