# Klax — release notes

What changed in version 2 (`src/`), newest first, written for the developers
building the real product from it. Each entry says what the user sees, where
it lives in the code, and what is still sample data or a placeholder.

Background reading: **PRODUCT.md** (what the product is), **HANDOFF.md**
(flows), **PROGRESS.md** (v1 → v2 and what is still to do), **DESIGN.md**
(tokens and rules). Version 1 (`versions/version-1/app`) is frozen and is not
affected by anything below.

Everything here is front-end only. There is no backend: agents, chats,
projects and dashboards are sample data in `src/lib/`, and "Buddy builds it"
is a timer (`BUILD_MS` in `src/lib/dashboards.ts`) followed by a canned answer.

---

## 2026-12-13

Pushed to `main`. **Not deployed:** `dev` (what Blocks deploys) and the live
site are unchanged.

### Home page: choose the agent, then the project

- The home page message box now has an agent chooser first, then
  **Choose Project** beside it: **Buddy ▾ | Choose Project ▾**.
- **Buddy is selected by default.** The menu lists Buddy first, then every
  agent; picking one addresses the box to it (the placeholder becomes "Write
  to Scout", and so on). Picking Buddy goes back.
- The chooser was already built but hidden; it is now on
  (`SHOW_AGENT_CHOICE = true` in `src/components/chat/ChatComposer.tsx`).
  Its old last option, "New agent with Buddy", is replaced by Buddy at the top.
  In code, no agent chosen (`homeAgent` undefined in `AgentChat`) means Buddy.

### Agent settings: View only tag

- Agents can be shared with someone to **view** or to **edit**. When you open
  the settings panel of an agent you can only view, a "View only" tag (eye
  icon) shows under its name. An agent you can edit shows no tag.
- **Only the tag for now.** The fields of a view-only agent can still be
  changed; locking them, and the sharing flow that sets the access, come later
  with the backend.
- Sample data: every agent except Buddy and Scout is marked view-only with
  `access: 'view'` on `ChatAgent` in `src/lib/agentChat.ts`; Scout stays
  editable. The tag is in `src/components/chat/AgentPanel.tsx`, under
  `NameField`.

### Agent settings: Description and Instructions text size

- The Description and Instructions boxes now use the same 14 px text
  (`text-sm`) as the rest of the panel (Visibility, Model, Actions) at every
  width. They were 16 px below 640 px. `field` in
  `src/components/chat/AgentEdit.tsx`.

### Sidebar: chat history beside each agent (temporary)

- Hovering an agent row (Buddy included) shows a clock icon left of the
  three-dot menu. Clicking it opens that agent's chats in a panel beside the
  sidebar, grouped Today / Yesterday / Previous 7 days / Earlier, with
  New chat and per-chat rename, delete and move-to-project. This is the same
  panel version 1 has.
- **Temporary, for one or two weeks.** The backend is not ready yet for
  single-thread conversation (one continuous conversation per agent), so for
  now each agent keeps separate chats, and this history icon is how you get
  back to them. It goes away once the backend supports a single thread.
  It is switched on by `SHOW_HISTORY = true` in
  `src/components/chat/ChatSidebar.tsx`; set it to `false` to hide it. When it
  is removed for good, delete `src/components/chat/AgentFlyout.tsx` (copied
  from v1) and the `onMoveThread` / `onCreateProject` props it needed.
- Not in the collapsed (icon-only) sidebar.

### Chat header: three dots for the threads panel

- In a chat, the top-right button that opens the Threads panel (the chat's
  tasks, files and approvals) now shows three dots (•••) instead of a clock.
  Same behaviour as before.
- On a project page the same button opens chat history, so it keeps the clock.
- `src/pages/agent/AgentChat.tsx`, the button with `historyButton`.

---

## 2026-12-10

### Dashboard builder: start by choosing where the numbers come from

- **Create dashboard** now opens straight into the two-column builder: chat
  on the left, an "Untitled dashboard" preview on the right.
- Until the first version exists, the chat column asks **"Where do your
  numbers come from?"** with:
  - **Use a connector** ("numbers stay up to date"): a menu of Google Sheets,
    HubSpot, Salesforce, Stripe, Notion.
  - **Import a file** ("CSV, Excel, or JSON"): the system file picker
    (`.csv, .xls, .xlsx, .json`).
  - **Choose design system…**: Klax default, Compact, High contrast.
  - The message box stays at the bottom for describing the dashboard instead.
- The preview says "Your dashboard shows here once Buddy builds it" until then.
- **Placeholders, behaviour to come from design:** choosing a connector or a
  file sends that choice to Buddy as a message and Buddy builds a first
  version, but nothing is connected or read and the dashboard is not based on
  the choice. The design-system choice is stored but does not change the look.
- `SourcePicker` in `src/components/dashboards/DashboardsPage.tsx`; the lists
  are `CONNECTORS` and `LOOKS` in the same file.

---

## 2026-12-09

### Dashboards home

- Opened from **More → Dashboard**. Three tabs: **All**, **Templates**, **Yours**.
- With no saved dashboards, All shows an empty state (illustration, "No
  dashboards yet", **Create dashboard**), then a dashed divider and the
  templates. Once one is saved, Create dashboard moves to the right of the tabs.
  Users start with no saved dashboards.
- Toolbar on the right: search (expands into a field; Escape or × clears and
  closes), a topic filter (Agents, Sales, Finance, Operations; a dot marks an
  active filter), and a list / grid toggle.
- `src/components/dashboards/DashboardsPage.tsx` (`Home`); templates and
  sample data in `src/lib/dashboards.ts`. Saved dashboards live in
  `AgentChat` state only and are lost on reload.

### Dashboard builder layout (like an artifact in Claude)

- The builder has no page header. Its own bar ("All dashboards" back link)
  sits over the chat; the preview runs the full height from the top.
- Each Buddy answer is a version with a card in the chat; any version can be
  reopened. **Save dashboard** keeps it in Yours.
- Below roughly 900 px of builder width, Chat and Dashboard become tabs.
- Dashboard text scales with the preview's width (container query units
  clamped between design tokens), in `src/components/dashboards/DashboardView.tsx`.

### Projects page

- Search and sort are icons beside **New project** (sort: Activity or Name),
  replacing the large search field and the "Sort by" row.
- Search uses the shared `src/components/ui/SearchToggle.tsx`, also used by
  Dashboards.

### Sidebar

- **Top bar:** logo on the left; on the right three round buttons:
  notifications (outline bell with a count), **+** (new chat with Buddy) and
  collapse. Search, Projects and More stay below as rows.
- **Collapsed sidebar** is a 64 px icon rail: expand, +, search, More, a
  divider, Buddy and every agent as avatars with status dots (waiting orange,
  working teal, done green), and the account avatar at the bottom.

### Project page and project chats

- **Talk to** lists Buddy and every agent, Buddy by default. The add-agent
  controls were removed from that bar (the Agents card further down still has
  its own +).
- Starting a chat from a project keeps that project selected in the
  composer when you later open that agent's chat.
- Skipping onboarding, or starting other work with Buddy, gives the normal
  composer instead of the onboarding one.

---

## 2026-12-08

### Agent list ordered by state

- The sidebar lists agents in this order: waiting for your approval or
  answer, then working, then finished and not yet opened, then idle; pinned
  agents keep their order within each group. A waiting agent's row shows what
  it asks and opens that chat.
- **Create agent** is hidden (Buddy creates and updates agents), and the
  working/done stack at the bottom of the sidebar is hidden, because the list
  order already says the same. Both are behind `SHOW_CREATE_AGENT` and
  `SHOW_WORK_STACK` in `src/components/chat/ChatSidebar.tsx`.
- Five more sample agents, at least one in each state: Contract reviewer,
  Social media, Recruiter, Meeting notes, Support triage
  (`src/lib/agentChat.ts`, `src/lib/conversations.ts`).

---

## Known issue: deploys

Since 2026-12-08 the Blocks pipeline reports successful deploys, but
https://dbgeng-eunmd.slsblx.com still serves the 2026-12-08 build (builds
`57f0f3b2…` and `58d8e0ef…` never went live). Raised as a Blocks-side issue;
the code builds and runs fine locally (`npm run build`).
