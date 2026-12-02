# Klax — progress

What has been built, what changed from version 1 to version 2, and what is
still to do. Written 2026-12-02. Version 2 (this folder) is the latest and is
the one going to GitHub.

## The two versions

| | Version 1 | Version 2 |
| --- | --- | --- |
| Where | `versions/version-1/app` | this folder (`src/`) |
| Dev server | port 5174 | port 5173 (`npm run dev`) |
| Status | Frozen on 2026-12-01, kept for comparison | Latest, all new work goes here |

Version 2 started as a copy of version 1. Everything in **Part 1** is in
both; **Part 2** is new in version 2.

## Where to look (version 2)

The app opens on Login. Login goes straight to the agent dashboard
(onboarding is skipped for now, `SKIP_ONBOARDING` in `src/App.tsx`).

| Address | Screen |
| --- | --- |
| `/#agent-chat` | Dashboard: the home page, agents, chats, projects |
| `/#admin/usage`, `/#admin/teams`, `/#admin/billing` | Settings, admin view |
| `/#personal/account`, `/#personal/usage` | Settings, member view |
| `/#settings`, `/#admin-settings` | Settings as a window over the old dashboard |
| `/#chat-limit` | The out-of-credits message in chat |
| `/#usage` | The first Usage screen |

---

## Part 1 — Done in both versions

### Login and onboarding
- Login screen.
- Onboarding with Buddy (role and department, with skip). It is built, but
  login skips it until the updated onboarding design arrives.

### Settings — admin
Full-screen settings with Account, Usage, Teams and Plans & Billing.

- **Usage:** simple charts; daily, monthly and credit views; a top section
  with credits bought and used for each package (Starter, Standard, Pro) as
  bars and percentages.
- **Teams → People:** list, search by name or email, assign a plan, Invite
  beside the filter, active / inactive (the admin can switch it), a tag on
  anyone who asked for an upgrade.
- **Teams → Requests:** a toggle to give credit access, Upgrade or Decline.
- **Teams → Usage:** every person's usage, top 10 first, with a way to see
  anyone.
- **Add people:** a stepper that starts with buying seats when none are left.
- **Plans & Billing:** plans, invoices, invoice download. Seats are bought one
  plan at a time; each plan card says Buy seats or Manage seats; one seats
  dialog for every seat button.
- **Account:** Profile, Security (password, two-factor), Personalization,
  Tools permissions, Models (EU, USA and Chinese regions, models chosen per
  region), Subscription (seats, cancel plan, billing details).
- **Integrations / Connections.**
- Cards in a row share one height.

### Settings — member
- Personal usage with the daily limit and when it resets.
- The out-of-credits message in chat.
- Request an upgrade or extra credit from the admin.
- Personal integrations.

### Agent dashboard
- Left sidebar, 280 px, that folds away on a laptop and becomes a drawer on
  smaller screens.
- Account menu at the bottom of the sidebar (profile, settings and more).
- Agents in the sidebar with the yellow **working** shimmer while they work.
- **Notifications:** agent-first panel ("Needs you", "Finished" and so on),
  the onboarding reminder until onboarding is finished, tabs so nobody has to
  scroll.
- **Projects:** anyone can create one; a project can have several agents and
  carries its own context; projects can be assigned to an agent.
- **Agent drawer** with Edit, Routine and Skills tabs (routines can be run
  now, edited, deleted).
- **Chat history** docked on the right for one agent: grouped by day
  (Today, Yesterday, Previous 7 days, Earlier), Recent / Projects / Routines,
  search that can widen to every agent.
- Create agent and agent preview screens.

---

## Part 2 — New in version 2

### Home page (Figma 8988-198415)
- The app opens on the new home page: Buddy, the greeting, one chat box and
  **Agents for you** (ready-made agents; picking one adds it to your agents
  and opens it).
- The design's own side navigation is replaced by our sidebar; the page is
  set for 1440 and responsive below that.
- From the box: pick who it is for and which project the chat is filed in.
  A message with nobody chosen goes to Buddy, who builds an agent for it.
- **Incognito chat:** listed nowhere, deleted when you leave it.
- **Voice:** dictation and voice mode in the chat box (prototype, nothing is
  recorded).
- Buddy can be moved around the home page and flies to the sidebar's work
  cards when they show.

### Agents and chats
- **Agent chats open beside the sidebar,** level with the agent's row and
  joined to it, instead of covering the page.
- **Agent settings (Edit):** model, actions (web search and others) and
  knowledge files.
- **New chat** from the sidebar and from the agent's list.
- Chats work as a prototype: you can send, the agent works, stops on request
  and answers; unsent text is kept per chat; the newest chat moves to the top.
- **Done state:** when an agent finishes it answers, plays a short sound and
  shows a green done mark until you open the chat. Shown on Invoice chaser;
  Siera keeps the old shimmer so the two can be compared.
- Each sidebar row shows the last thing said, or what the agent is doing while
  it works.
- **Work cards** at the bottom left of the sidebar: every chat at work, or done
  and not yet opened, as a small stack you can swipe through or fold.
- Buddy is listed like any other agent.

### Sidebar
- **Edit sidebar:** keep up to two places (for example Projects) between
  Search and More; remembered on this device.
- Projects under each agent are hidden for now (search still finds them).
- Sidebar search finds Buddy, agents and projects; chats are searched in the
  history panel.

### Projects
- **Projects page:** every project, with search, sort and a card each (what
  it is for, last activity, which agents work in it). Create a project here.
- **Project page in the Manus layout:** the project's chats are its tasks; a
  chat box starts a new one with any agent in the project; agents can be added
  or removed (one that leaves takes its chats out).
- Filing a chat under a project its agent doesn't have yet adds that project
  to the agent.

### Notifications
- Four tabs instead of five. "From Klax" (credits, sign-ins, news) no longer
  has its own tab and closes the All list instead.
- New pill-style tabs, shared with the agent panel and chat history.

### Visual polish
- New icons: clock for history, open folder with a dot for projects.
- A lighter "selected" colour for the chosen row in lists and settings.
- Chat box: rounder (20 px), a soft shadow that gets stronger while typing.
- Greeting text that scales from 28 px on a phone to 36 px on a laptop.

---

## Part 3 — Done outside the code

- **Figma (Klax-ai file):**
  - Onboarding screens.
  - Admin and member settings, by flow, with a clickable prototype (updated
    2026-11-01 and 2026-11-03).
  - All app screens, by flow, with a clickable prototype (2026-11-25).
- **Developer handoff:** working shimmer spec — `design/handoff/working-shimmer.html`
  and `working-shimmer.json`.
- **Brand kit:** brand guideline PDF, logos for dark and light backgrounds,
  favicon (Buddy's face), the "Klax AI" naming rules.
- **Mobbin research:** onboarding, role selection, product tours, admin usage,
  teams, billing, account, add people, notifications, project pages, chat
  history.

---

## Part 4 — Still to do

### Waiting on a decision or a design
1. **Chat history page:** 16 Mobbin references sent; choose one to build.
2. **Onboarding:** the updated design is still to come; login skips it until
   then.
3. **Billing:** when a seat is added partway through a month, does the admin
   pay the whole month (built now) or only the days left?

### Not built yet
4. **Figma is behind:** nothing after 2026-11-25 is there — the new home page,
   agent settings, chats beside the sidebar, the done state, work cards, Edit
   sidebar, the Projects page, the Manus project page, incognito, voice and the
   new icons.
5. **Teams → Seats and Credits tabs:** hidden since 2026-11-01.
6. **Notifications:** @mentions, which come with the people features.
7. **View all agents** page.
8. A setting to turn the **done sound** off.
9. **Delete a project.**
10. **More menu** items that do nothing yet.
11. **Share** buttons that do nothing yet.
12. Knowledge text says "to the project"; it may need to say "to the agent".
13. Chat box text size across screen widths.

### Before this goes live
- No backend: every chat, agent, project and person is sample data in
  `src/lib/`.
- No router or real sign-in; screens are chosen by the address (`#…`).
- No admin / member roles yet; both views are reached by address.
