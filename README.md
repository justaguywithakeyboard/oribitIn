# Orbitin — Student Mentorship & Collaboration Platform

> **Connect. Collaborate. Grow.**  
> Built for students of **PES College of Engineering (PESCE), Mandya** (self-declared campus affiliation; no college email required).

## Platform Sections

1. **Dashboard (`/dashboard`)** — Personalized rule-based mentor, team, discussion, and resource recommendations with transparent reasons.
2. **Discover (`/discover`)** — Search and filter PESCE students by skills, interests, department, academic year, and mentor availability.
3. **Mentorship (`/mentorship`)** — Dual-role mentorship across any academic year, request workflow, and active mentorship management.
4. **TeamUp (`/teamup`, `/teamup/new`, `/teamup/[id]`)** — Create or join hackathon, CP, software, hardware, study, and open-source teams, view missing-skills gaps, or post a *Looking for Teammates* listing.
5. **Community (`/community`, `/community/[id]`)** — Q&A and discussions with upvotes, nested replies, and optional **anonymous posting & anonymous answering**.
6. **Resources (`/resources`, `/resources/[id]`)** — Tutorials, study notes, roadmaps, placement experiences, project ideas, bookmarks, and private attachment downloads.
7. **Messages (`/messages`)** — Real-time 1:1 direct messages and auto-provisioned Team Discussions powered by Supabase Realtime Broadcast & Presence.
8. **Notifications (`/notifications`)** — Live unread indicators and filterable activity feed.
9. **Profile & Safety (`/profile`, `/u/[username]`, `/moderation`)** — Showcase skills/projects/achievements, manage visibility, block/report users, and review reports.

## Tech Stack

- **Frontend:** Next.js 16 (App Router, `proxy.ts`, Cache Components), TypeScript, Tailwind CSS v4, `shadcn/ui` (`base-nova`), `nuqs`, `zod`
- **Backend & Auth:** Supabase (PostgreSQL + RLS + FTS/`pg_trgm`, Email + Google & GitHub OAuth, Storage, Realtime)
- **Deployment:** Vercel (Hobby) + Supabase (Free)

## Repository Structure

```text
orbitin/
├── master_plan.md              # Product specification
├── implementation_plan.md      # Architecture & engineering plan
├── backend/
│   └── supabase/
│       ├── config.jsonc
│       ├── migrations/         # 0001..0010 SQL migrations, RLS, RPCs, Storage, catalogs
│       ├── seed.sql            # Local CLI seed data
│       └── tests/              # RLS & anonymous masking SQL smoke tests
└── frontend/                   # Next.js 16 application (Vercel Root Directory)
    ├── scripts/seed-demo.ts    # Remote-safe Supabase Auth Admin demo seeder
    └── src/
```

## Quick Start (Free-Tier Supabase + Vercel)

### 1. Configure Environment Variables

Copy `frontend/.env.example` to `frontend/.env.local` and fill in your Supabase keys:

```bash
cp frontend/.env.example frontend/.env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only; used for `pnpm seed:demo` — mark **Sensitive** on Vercel)*
- `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` locally, your Vercel URL in production)

### 2. Push Database Migrations

```bash
cd backend
pnpm dlx supabase login
pnpm dlx supabase link --project-ref <your-project-ref>
pnpm dlx supabase db push --remote
```

### 3. Configure Auth (Google, GitHub & Demo Email)

In **Supabase Dashboard → Authentication**:
1. **Providers → Google & GitHub:** Add your OAuth Client ID & Secret with Authorized Redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`.
2. **Providers → Email:** Set **Confirm email = OFF** for hackathon/demo testing (avoids Supabase Free Tier's 2 built-in emails/hour cap).
3. **URL Configuration:** Add `http://localhost:3000/auth/callback` and `https://<your-vercel-domain>/auth/callback` to **Redirect URLs**.

### 4. Seed Realistic PESCE Demo Data & Run Locally

```bash
cd frontend
pnpm install
pnpm seed:demo
pnpm dev
```

Demo accounts (password: `OrbitinDemo@2026`):
- `sneha.aiml@orbitin.demo` (1st Year AIML mentee)
- `rohan.cse@orbitin.demo` (2nd Year CSE web mentor)
- `diya.ise@orbitin.demo` (3rd Year ISE full-stack mentor)
- `aarav.cse@orbitin.demo` (4th Year CSE CP lead & moderator)

### 5. Deploy to Vercel (Hobby)

1. Import the repo in Vercel and set **Root Directory** to `frontend`.
2. Add the environment variables from step 1 (`SUPABASE_SERVICE_ROLE_KEY` marked Sensitive).
3. Deploy and verify `NEXT_PUBLIC_SITE_URL` + Supabase Redirect URLs match your live domain.

## Scripts (`frontend/`)

- `pnpm dev` — Start Next.js 16 dev server
- `pnpm build` — Production build
- `pnpm typecheck` — Run `tsc --noEmit`
- `pnpm lint` — Run ESLint
- `pnpm test` — Run Vitest unit tests
- `pnpm seed:demo` — Populate demo PESCE users, teams, posts, and resources
