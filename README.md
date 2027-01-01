# Ulo

Ulo means “home” in Igbo. Ulo is Grina's simple team management platform:
sign in to work, see and update your tasks, chat with the team, and read
announcements — with private management tools for team leaders. It is built
with Next.js, Tailwind CSS, and Framer Motion.

**Branding:** the Ulo logo (house/U mark + wordmark) keeps its original
shape. Its colours are now Grina navy/gold — navy `#0A1F44` / `#071630` /
`#0A1A38`, gold `#C9A227`, gold-soft `#F4E9C8`, background `#F4F0DB`,
ink `#101828` — replacing the old green palette throughout the app and in
every logo file in `public/brand/`.

**Surface tint:** card and panel surfaces are not pure white — they use
the `bg-ulo-card` utility, a shiny satin greenish-gold gradient defined
in one place in `app/globals.css`: a greenish-gold base sweep (`#F0E4B8`
→ `#E9DDAE` → `#E5D6A4` → `#E2D29C`) feathered with wine (`#7A1F2B`,
top-left) and navy (`#0A1F44`, bottom-right) at low alpha, plus a pale
specular sheen — see the `.bg-ulo-card` rule there. `--ulo-surface` in
`:root` and `--color-ulo-card` in the theme tokens hold the solid
mid-tone (`#E7DCAC`) used as the gradient's fallback and by the
`bg-ulo-card/70|85|95` blends. The page background (`--background` /
`ulo-mist`) is a richer warm tint (`#F4F0DB`) so the panels lift from
it. To change the treatment, edit those values only. The navy sidebar,
gold buttons, form inputs and the Daily call panel deliberately keep
their original colours.

**Dark mode:** a Light/Dark toggle (sidebar, mobile drawer, login page)
switches the whole app. The choice persists per device in a `ulo-theme`
cookie + `localStorage` (default light); the root layout renders the
`dark` class server-side from the cookie and an inline pre-paint script
keeps it flash-free. All colours flow through the `--ulo-*` tokens in
`app/globals.css` — under `.dark` the tokens flip to a deep-navy palette
(`--background` `#060D1F`, ink `#F5F1E3`, card fallback `#131F3A`) and
`.dark .bg-ulo-card` swaps the satin gradient for a dark version (deep
navy base, wine feather, subtle gold-green sheen). To retune dark mode,
edit those token values only.

**Languages (English / Français):** an EN | FR switcher (same places as
the theme toggle, plus Profile) re-renders the whole app in the chosen
language. The choice persists per device in a 1-year `ulo-lang` cookie
(default `en`). All interface text lives in typed dictionaries under
`lib/i18n/strings/` (one file per area; `fr` is typed against `en`, so a
missing French string is a type error), merged in
`lib/i18n/dictionaries.ts`. Client components use `useI18n()` from
`lib/i18n/client.tsx`; server components use `getI18n()` from
`lib/i18n/server.ts`. Server-action and API error/success messages are
localized separately: they are written in English and passed through
`loc()` (`lib/i18n/server.ts`), which looks the string up in
`lib/i18n/action-strings.ts` when the caller's cookie is French. Dates
and times go through `lib/i18n/format.ts` (date-fns + Intl with
`fr-FR` / `en-GB`). Learning *lesson body* content stays in its
authored language (only course/lesson titles and UI chrome translate),
and user-generated content (messages, task titles, announcements) is
never translated. Push notifications sent to *other* users are composed
server-side without a per-recipient locale and stay in English.

## Run locally

PostgreSQL holds staff accounts, tasks, and comments.

```bash
cp env.example .env.local
npm install
npm run db:prepare
npm run dev
```

Set `SESSION_SECRET` in `.env.local` before signing in. `npm run db:prepare` starts the local Postgres container on port 5433 and applies migrations. In production, point `DATABASE_URL` at the managed PostgreSQL database and run `npm run db:migrate` during deploy.

Open [http://localhost:3000](http://localhost:3000).

## End-to-end tests

```bash
npm run test:e2e
```

Playwright builds the app, starts it on port 3100, and checks sign-in, staff management, tasks, profile, coming soon rooms, and the API.

## Demo accounts

Seeded demo accounts (admin / manager / staff) are listed in `lib/store.ts`.
Their passwords are **not** printed on the sign-in page any more — share them
privately with whoever needs to test, and change them before real use.

Staff data is stored in PostgreSQL with targeted Prisma queries. An empty database is seeded on first read, and an existing `data/ulo.json` file is imported when the database has no staff yet.

## Staff invites by email

When an admin adds a person in **People**, Ulo emails them an invite at
their work email: a one-time **set-password link** (`/set-password?token=…`,
only the token's SHA-256 hash is stored, 7-day expiry, single use). Setting
a password activates the account; the person then signs in normally. An
admin-set temporary password still works as a fallback, and invited people
can be re-invited from their Edit card ("Resend invite email").

Email is sent with **Resend**, server-side only: set `RESEND_API_KEY` (and
optionally `EMAIL_FROM`) in the server env. The sender address must be on a
domain verified in the Resend account — production sends as
`Ulo by Grina <operations@grinapay.com>`. If email is not configured, the
People screen says plainly that the invite was **not** sent.

## What is in the house

- Staff sign-in, sessions, profile, and password changes
- User management for admins, including roles and assigned permissions
- Task manager with grid/list views, status, priority, comments — and
  **file attachments** on tasks (see below)
- Staff chat with channels, rooms, direct messages, message history, and
  live updates over SSE
- Announcements feed with create/edit/pin/delete and live updates over SSE
- Leave requests with approvals (see below)
- Calendar; a coming soon room for documents

### HR — check-in, who's in, who's online

- Every staff member gets a big **Check in** button on the dashboard —
  choose **Office** or **Home** — and **Check out** when done. One check-in
  per person per day.
- The dashboard **Who's in** panel shows who has checked in today, where
  they are working from, a green **online** dot (seen in the last 5 minutes)
  and last-seen times. All staff can see this panel.
- Everyone gets an **HR page** (`/hr`) in the main nav. Leaders
  (admin/manager) see the full page: today's check-ins, who is online now,
  days present this week, recent logins (every successful sign-in is
  recorded) and the Leave and Learning sections below. Staff opening HR
  see **only the Leave and Learning sections** — no attendance, presence
  or login data is loaded for them at all; the split is enforced on the
  server, not by hiding panels.

### Leave — requests and approvals

- Leave lives **inside the HR section** — there is no separate Leave item
  in the main nav (the old `/leave` address redirects to `/hr#leave`).
  The request form asks for the type of leave (annual, sick, personal,
  unpaid, other), a **From** date and a **To** date, and shows the range
  with its day count as you pick — e.g. "Mon 4 Jan 2027 → Fri 8 Jan 2027 ·
  5 days" (calendar days, inclusive). The To date must be the same day as
  the From date or after it.
- **HR and management are in charge of approvals.** Admins and managers
  see an **Approvals** queue in the Leave section of the HR page with
  every pending request in their company, and approve or decline with an
  optional note. A requester can cancel their own request while it is
  still pending.
- **Nobody can decide their own request.** Your own requests never
  appear in your Approvals queue, and the server action refuses the
  decision too — another manager or HR has to decide it.
- The leaders' Leave section also shows who is on leave today and
  upcoming approved leave. The dashboard and HR **Who's in** lists also
  mark anyone with approved leave covering today as **On leave**.
- Notifications are the usual free Web Push: a new request pings the
  company's active admins/managers (never the requester), and the
  decision pings the requester.

### Calendar — events and recurring meetings

- The **Calendar** page shows company events on a month grid plus an
  **Upcoming** list (next 60 days). Task due dates still appear in the
  day detail, marked as tasks.
- **Only HR and management (admin/manager roles) create, edit or delete
  events** — enforced in the server actions, not just by hiding the
  button. Everyone in the company can view the calendar.
- An event has a title, date, start/end time (or all-day), an optional
  location or meeting link, and notes. **Repeat: Weekly** adds weekday
  picks (e.g. Mon + Fri for staff meetings) and an optional "repeat
  until" date; no end date means the series keeps going.
- Editing or deleting a weekly event edits/deletes the **whole series**
  (v1 has no per-occurrence exceptions) — the form says so when you edit
  a series.
- Times are stored as the exact wall-clock the creator picked (no
  timezone conversion), so an event reads the same for every viewer.
  Creating an event sends the usual free Web Push to the company's
  active users except the creator.

### File attachments on tasks

Open a task to attach a file (PDF, common images, text/CSV, Office
documents, ZIP; 10 MB max) and to download files others attached. Files
can also be attached while creating a task: pick them in the **New
task** form and they upload to the new task through the same route as
soon as it is created.
**For now files are stored on the server's local disk** in the directory
named by the `UPLOAD_DIR` env var — production sets
`UPLOAD_DIR=/var/lib/ulo/uploads`, owned by the service user, because the
app directory is root-owned and the service cannot create folders inside
it. When `UPLOAD_DIR` is unset the code falls back to `data/uploads/`
under the app directory (local development). Files are never in
`public/`, and downloads go through an authenticated route that checks
the task belongs to your company.
**Production should move attachment storage to object storage**
(e.g. S3/R2) so files survive redeploys and can be served at scale —
the storage helpers in `lib/attachments.ts` are the one place to change.

### Learning & Development Centre

Learning lives **inside HR**, side by side with Leave in a two-column
grid — there is no separate Learning item in the main navigation, and
`/learning` redirects to `/hr#learning`. Staff opening HR see only the
Leave and Learning sections (their own leave and their own progress);
leaders see the full HR page with the same grid. Course and lesson
content lives as structured data in `lib/learning/courses.ts` — a new
lesson is a data entry, not a new page — and course/lesson pages are
served at `/learning/[courseSlug]` and
`/learning/[courseSlug]/[lessonSlug]`, linked from the HR section.
Lessons render text, phrase cards, dialogues, steps, word lists and
model posts, end with an optional instant-feedback quiz and a practice
task, and a **Mark lesson complete** button records progress in the
`LessonProgress` table (one row per user per lesson); course cards and
course pages show each signed-in user's own progress.

Two courses are published:

- **Basic Communication in French** (bonus, A1) — Lesson 1
  “Bonjour ! Greetings & Introductions” is complete; Lessons 2–4 show as
  locked “coming next” entries with no fake content.
- **Introduction to the Grina Platforms** — four lessons (the Grina
  story, GrinaPay, Grina AI & Ulo, and telling the story on social
  media), with the public-wording rules baked in.

### Companies / workspaces (selling Ulo as a service)

Every user, task, announcement, chat channel and check-in belongs to a
**company**. The seeded Grina team is the first company (`company-grina`).
Server-side queries for the directory, tasks, comments, announcements,
chat channels and messages, HR, attachments, and admin user management
are all scoped to the signed-in user's company, so one firm cannot list
or open another firm's people, work or chats; cross-company records
answer “not found”.

One deliberate exception: **email addresses stay globally unique** across
all companies, not unique per company. Sign-in finds the account by email
alone, so one email must mean one account — allowing the same email in
two companies would make login ambiguous and risk signing someone into
the wrong workspace. A person who works for two firms needs a separate
email address for each.

Billing per company is not built yet — the company separation above is
the foundation it will sit on.

### Team calls (via Daily.co)

Chat has a **Start call** button. Calls use Daily.co (managed WebRTC —
see `docs/plans/chat-and-voice.md`). Daily includes **10,000 free
participant-minutes a month**, then pay-as-you-go per participant-minute,
so team calls are effectively free at small-team scale. Until the
provider is connected, the button plainly says calls are not connected
and the API returns `503` — nothing is faked.

When connected, a channel has **one shared call at a time**: the first
person to start creates a private Daily room (Prebuilt UI, ~2 hours)
and a `CallSession` row for the channel; everyone else who presses the
button gets their own meeting token for the **same room** and joins the
call already in progress (the button shows "Join call" with the
starter's name while a call is live — the chat polls the call state
every ~15 seconds). The call sits in a docked panel (expandable,
minimisable) so chat stays usable during the call; Daily Prebuilt
inside the panel provides screen sharing and in-call chat. Leaving
only closes your own panel — the person who started the call, or an
admin/manager, can **end the call for everyone**, which deletes the
Daily room and the session row. Expired sessions are cleaned up lazily.
The Daily API key never reaches a browser: the API returns only the
short-lived room URL + token.

**Guest meeting links:** while a call is live, channel members see a
**Copy meeting link** button (in the chat header and in the call
panel). The link is `https://ulo.grinapay.eu/join/<token>`: anyone
holding it opens a branded page, types their name, and joins the **same
room** as a guest (display name "<name> (guest)") — no Ulo account and
no Ulo session; the guest sees only the call, never Ulo itself. The
link dies with the call: ending the call for everyone deletes the room
and the session row, and the link also stops working at the call's ~2h
expiry. One deliberate tradeoff: the share token is stored **raw** in
the `CallSession` row (not hashed) so the link can be re-shown to
channel members for as long as the call is live. The row is
server-only, the token is returned only to authenticated channel
members (via the access-checked calls API), and its whole lifetime is
the call's — at most ~2 hours.

**How the Daily key is set (server-side only):**

- Preferred: the **one-time setup page** at `/setup/daily-key`. At deploy
  time a one-time token is generated on the server and only its SHA-256
  hash is stored (24h expiry, single use). Whoever holds the setup link
  pastes the Daily API key (Daily dashboard → Developers → API keys)
  into that page once; the key is saved to the server-side settings
  store, the token is burned, and the page is gone (404) afterwards.
  The key is never rendered or returned by any API after saving.
- Fallback: set `DAILY_API_KEY` (and optionally `DAILY_DOMAIN`,
  default `grina.daily.co`) in the **server environment only**
  (`.env.local` locally, the host's env in production) and restart Ulo.

Never put the key in code, in the repo, or in chat.

These are in-app internet calls, not phone-number (PSTN) dial-in.

### Background notifications (Web Push — free)

While Ulo is open, chat and announcements already update live (SSE).
Background push covers the rest of the day: a notification lands on a
person's phone or computer **even when Ulo is closed**, for:

- a new chat message (channel members / the whole company for public
  channels, sender excluded),
- a task assigned or reassigned to them (not when they assign it to
  themselves),
- a new announcement (everyone active in the company except the author).

It is the standard **Web Push** protocol — **free, with no provider
account and nothing to subscribe to**. The server holds a VAPID keypair
and delivers with the `web-push` package; each browser delivers through
its own built-in push service.

**Keys:** the keypair is generated once (on the server:
`npx web-push generate-vapid-keys`) and stored **server-side only** in
the `WEB_PUSH_VAPID_PUBLIC_KEY` / `WEB_PUSH_VAPID_PRIVATE_KEY` /
`WEB_PUSH_VAPID_SUBJECT` env vars (the settings store keys
`push.vapidPublicKey` / `push.vapidPrivateKey` / `push.vapidSubject`
work as a fallback). The **private key never leaves the server** — it is
not in git and no API returns it. Browsers receive only the public key,
from the authenticated `GET /api/push/config` route, when a signed-in
user turns notifications on.

**How it fits together:**

- `public/sw.js` is the service worker: it shows the notification
  (title, short body, Ulo icon, tagged per event type) and opens/focuses
  the right page on click — chat, tasks, or announcements. It is
  registered automatically for signed-in users.
- Subscriptions live in the `PushSubscription` table (one row per
  device/browser, unique by endpoint). `POST /api/push/subscribe` and
  `POST /api/push/unsubscribe` manage the signed-in user's own rows;
  sends that the push service answers 404/410 are pruned automatically.
- Profile → **Notifications on this device** is where each person turns
  it on for the device in their hand, sees honest states (on, off,
  blocked by the browser, unsupported), and can send themselves a test
  notification.

**Phones:** Android/Chrome and desktop browsers work from the browser
tab. **iPhone/iPad need iOS 16.4 or later and Ulo installed to the home
screen** (Share → Add to Home Screen) — Apple only allows Web Push
inside the installed app, so Profile explains exactly that when it
detects an uninstalled iOS browser.

One honest limit: a notification reaching a real phone can only be
proven on a real device — the first person to turn it on in Profile and
tap **Send test notification** proves it for their device.

## Documentation

Product and architecture plans live in [`docs/`](./docs/README.md), including the [chat and group voice plan](./docs/plans/chat-and-voice.md).
