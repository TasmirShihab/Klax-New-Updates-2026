/**
 * Onboarding (Figma 8988:195261): three questions Buddy asks in its
 * "Onboarding & Welcome" chat. Any of them can be skipped; skipping lands on
 * the home page, and the chat or the notification's setup card picks up at the
 * first question still open. Answers live for the session only: no backend.
 */

export type SetupAnswers = { name?: string; team?: string; tools?: string[] }

/** The chat Buddy onboards you in. */
export const SETUP_THREAD = 'welcome'

/** Questions in order; the fourth step is the finish. */
export const SETUP_TOTAL = 3
export const SETUP_DONE = SETUP_TOTAL

export const TEAMS = ['Consultancy', 'Marketing', 'Sales', 'HR', 'Finance', 'Customer Support', 'IT', 'Executive / Founder', 'Design']

export const TOOLS = ['Outlook', 'Microsoft Teams', 'Excel', 'Word', 'OneDrive', 'Google Analytics', 'HubSpot', 'Google Docs', 'Slack', 'Google Sheets']

/** The box's hint on each question. */
export const SETUP_PLACEHOLDER = ['Type your name…', 'Or type where you work…', 'Or type the tools you use…']

export const answered = (a: SetupAnswers, step: number) => (step === 0 ? !!a.name : step === 1 ? !!a.team : step === 2 ? !!a.tools?.length : false)

/** How many questions have an answer. They are asked in order, so this is also the next one's index. */
export const setupCount = (a: SetupAnswers) => [0, 1, 2].filter((s) => answered(a, s)).length

/** The first question still open, or the finish. */
export const firstOpen = (a: SetupAnswers) => {
  const open = [0, 1, 2].find((s) => !answered(a, s))
  return open ?? SETUP_DONE
}

/** After answering `step`: the next open question after it, else the first open one, else the finish. */
export const nextOpen = (a: SetupAnswers, step: number) => [0, 1, 2].find((s) => s > step && !answered(a, s)) ?? firstOpen(a)

export const firstWord = (name: string) => name.trim().split(/\s+/)[0]

/** "Outlook, Excel & HubSpot". */
export const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} & ${items[items.length - 1]}`)

/** What Buddy asks at each step, given what it already knows. */
export function question(step: number, a: SetupAnswers) {
  if (step === 0) return 'Hi, I’m Buddy! What should I call you?'
  if (step === 1) return a.name ? `Hi, ${firstWord(a.name)}! Lovely to meet you. Which team are you on?` : 'Lovely to meet you. Which team are you on?'
  return `${a.team ? `${a.team}, got it. I will keep an eye out for the work that piles up there. ` : ''}And what do you usually work in? Pick as many as fit.`
}

/** What you said at each step, as your message in the chat. */
export function reply(step: number, a: SetupAnswers) {
  if (step === 0) return a.name ?? ''
  if (step === 1) return a.team ?? ''
  return listed(a.tools ?? [])
}
