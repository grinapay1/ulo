# Ulo

Ulo means “home” in Igbo. This is Grina’s in-house staff management app, built with Next.js, Tailwind CSS, and Framer Motion.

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

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@grina.org | HomeAdmin123! |
| Manager | manager@grina.org | HomeManager123! |
| Staff | amaka@grina.org | HomeStaff123! |

Staff data is stored in PostgreSQL with targeted Prisma queries. An empty database is seeded on first read, and an existing `data/ulo.json` file is imported when the database has no staff yet.

## What is in the house

- Staff sign-in, sessions, profile, and password changes
- User management for admins, including roles and assigned permissions
- Task manager with grid/list views
- Staff chat with channels, message history, and live updates over SSE
- Announcements feed with create/edit/pin/delete and live updates over SSE
- Coming soon rooms for calendar, documents, and leave

## Documentation

Product and architecture plans live in [`docs/`](./docs/README.md), including the [chat and group voice plan](./docs/plans/chat-and-voice.md).
