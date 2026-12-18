<p align="center"><img src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=1400&auto=format&fit=crop" width="100%" alt="pipelinepro hero" /></p>

<p align="center"><a href="https://pipelinepro-psi.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel" alt="Live demo" /></a> <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js" /> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></p>

# PipelinePro — Sales CRM

**Live demo:** https://pipelinepro-psi.vercel.app  
**Demo login:** `demo@pipelinepro.app` / `demo1234` (prefilled on the login page; demo data only)

A sales CRM for small teams: visual deals pipeline, contacts with notes, follow-ups,
and a weighted revenue forecast. Built by **Muhammad Ammar Amjad** as a full-stack
portfolio project (TypeScript · React · Next.js · Node.js · PostgreSQL).

## Demo account

| Email | Password |
|---|---|
| `demo@pipelinepro.app` | `demo1234` |

Or click **Open live demo** on the landing page — no sign-up, no card.

## Features

- **Landing** — live floor-board hero with rotating deal spotlight, December
  scoreboard strip, interactive close-rate forecast slider, rep leaderboard,
  lost-deal post-mortem, and pricing as a seat calculator
- **Dashboard** — open pipeline, weighted forecast (recomputed live from the
  board, hover a month to see its deals), win rate vs target, rep leaderboard
  with quota bars, animated stage funnel, hot deals with reasons, stale-deal
  list, follow-ups due, activity feed from real actions
- **Deals Kanban** — humanized cards (note snippet, next step + when, days in
  stage with amber stale flag, owner avatar, tags, hot only with a reason),
  drag-and-drop + tap-to-move, filters (owner / value range / stale only),
  sorting, bulk select + bulk stage move, CSV export, and a detail drawer to
  edit value/stage/probability/close date, read history, pin notes and book
  follow-ups that create real tasks
- **Contacts & companies** — search/filter, edit details, duplicate detection
  with one-click merge (notes and deals preserved), CSV export, notes drawer
- **Follow-ups** — grouped Overdue / Today / Coming up / Done, snooze
  (+1d/+3d/+1wk), inline priority changes, complete with undo
- **Cmd+K search** across deals, contacts and follow-ups; **notifications bell**
  for stale deals, overdue/due follow-ups and hot deals
- **Settings** — display currency (USD/EUR/GBP/PKR), win-rate target,
  stale threshold, renameable stage labels, full-workspace CSV export —
  all persisted and applied live across the app
- **API routes** — `GET /api/health`, `GET /api/deals`, `GET /api/analytics`

## Demo mode vs production mode (read this)

**Demo mode (default, what the live link runs):** zero environment variables, zero
paid services. The app ships with seeded fictional sales data; all create/move/
complete actions persist in the browser via `localStorage`. Reset any time from
the sidebar ("Reset demo data"). Nothing is sent to a server.

**Production mode (ready, not required for the demo):** `db/schema.sql` +
`db/seed.sql` define the full PostgreSQL model (users, companies, contacts,
notes, deals, tasks, activities) for a free-tier database. Set `DATABASE_URL`
(see `.env.example`) and point the API routes at PostgreSQL — the response
shapes already match the schema, so the UI does not change.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
npm start          # serve the production build
```

Requires Node.js 20+ (built and verified on Node 24).

## Deploy free (Vercel — recommended)

1. Push this folder to a GitHub repository.
2. Go to vercel.com → **Add New → Project** → import the repository.
3. Framework preset: **Next.js** (auto-detected). Root directory: this folder.
4. No environment variables are needed for the demo. Click **Deploy**.
5. Optional production database: create a free PostgreSQL database at
   neon.tech or supabase.com, run `db/schema.sql` then `db/seed.sql` against it,
   and add its connection string as `DATABASE_URL` in Vercel project settings.

Netlify alternative: **Add new site → Import from Git**, build command
`npm run build`, publish directory `.next` with the Next.js runtime plugin
(auto-installed for Next.js sites). Same optional `DATABASE_URL` step.

## Tech stack

- Next.js 15 (App Router) + React 19 + TypeScript (strict)
- Node.js API routes (`src/app/api/*`)
- PostgreSQL schema/seed (`db/`) ready for Neon/Supabase free tiers
- Hand-written CSS design system (slate/amber), mobile-first, no UI-kit dependency
- Dependencies: only `next`, `react`, `react-dom` (+ TypeScript types for dev)

## Attribution

PipelinePro is original code written for this portfolio. The CRM product idea and
deals-Kanban patterns were inspired by research into
[marmelab/atomic-crm](https://github.com/marmelab/atomic-crm) (MIT License,
© Marmelab) — no code was copied from that project. All demo companies, people
and amounts are fictional.

## Architecture

- Next.js 15 (App Router) + TypeScript + React 19, hand-written CSS design system (no UI kit).
- Seeded demo state in the browser (`localStorage`) so the live demo runs with zero keys and zero cost; numbers on screen are computed from that data.
- Node.js API routes under the app's `api/` folder mirror the domain for health/stats/data checks.
- `db/schema.sql` (+ seed where present) is the PostgreSQL schema for a production deployment on a free tier such as Neon or Supabase.

## License

MIT © 2026 Muhammad Ammar Amjad. See [LICENSE](LICENSE).

Pattern inspiration: marmelab/atomic-crm (MIT). Original code; no source copied.
