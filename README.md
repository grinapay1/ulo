# Ulo

Ulo means “home” in Igbo. Ulo is Grina's simple team management platform:
sign in to work, see and update your tasks, chat with the team, and read
announcements — with private management tools for team leaders. It is built
with Next.js, Tailwind CSS, and Framer Motion.

**Branding:** the Ulo logo (house/U mark + wordmark) keeps its original
shape. Its colours are now Grina navy/gold — navy `#0A1F44` / `#071630` /
`#0A1A38`, gold `#C9A227`, gold-soft `#F4E9C8`, background `#F6F7FA`,
ink `#101828` — replacing the old green palette throughout the app and in
every logo file in `public/brand/`.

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
- Calendar; coming soon rooms for documents and leave

### HR — check-in, who's in, who's online

- Every staff member gets a big **Check in** button on the dashboard —
  choose **Office** or **Home** — and **Check out** when done. One check-in
  per person per day.
- The dashboard **Who's in** panel shows who has checked in today, where
  they are working from, a green **online** dot (seen in the last 5 minutes)
  and last-seen times. All staff can see this panel.
- Leaders (admin/manager) also get an **HR page** (`/hr`): today's
  check-ins, who is online now, days present this week, and recent logins
  (every successful sign-in is recorded). Access is enforced on the server —
  staff are redirected away, not just missing a link.

### File attachments on tasks

Open a task to attach a file (PDF, common images, text/CSV, Office
documents, ZIP; 10 MB max) and to download files others attached.
**For now files are stored on the server's local disk** under
`data/uploads/` (never in `public/`), and downloads go through an
authenticated route that checks the task belongs to your company.
**Production should move attachment storage to object storage**
(e.g. S3/R2) so files survive redeploys and can be served at scale —
the storage helpers in `lib/attachments.ts` are the one place to change.

### Learning & Development Centre

The **Learning** page is in the main navigation: a centre page with
Language learning, Skills for the job, and Company know-how categories.
Courses are honestly marked “coming soon” — no courses are published yet.
The page structure is ready for per-company courses and progress tracking
in a later phase.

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

When connected, starting a call creates a private Daily room (Prebuilt
UI, ~2 hours) plus a meeting token for the signed-in user, and the chat
embeds the call in a panel. The Daily API key never reaches a browser:
the API returns only the short-lived room URL + token.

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

## Documentation

Product and architecture plans live in [`docs/`](./docs/README.md), including the [chat and group voice plan](./docs/plans/chat-and-voice.md).
