# LAB5601 Practice Mock Test

A timed computer-based mock test web application for Laboratory Technician (`LAB5601`) exam preparation, built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (Postgres, Auth, Row Level Security).

> **Note:** Unofficial practice environment. Do not use DHA or Prometric branding, and replace the development seed questions with original, professionally reviewed questions before production use.

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

Never prefix `SUPABASE_SECRET_KEY` with `NEXT_PUBLIC_`.

### 2. Database Schema & Seed

1. Open your Supabase project's **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
2. For development/testing, run [`supabase/seed.sql`](supabase/seed.sql) to insert 150 clearly labelled dummy questions across 8 laboratory topics.
3. In **Supabase Authentication → Providers / Sign In**, disable public sign-ups.
4. Create your first admin user in Supabase Auth (or via Dashboard → Authentication → Users), then promote them to admin in the SQL Editor:

```sql
update profiles set role = 'admin' where email = 'admin@example.com';
```

### 3. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- **Candidate Portal (`/dashboard`, `/exam/[id]`, `/result/[id]`)**:
  - 150 MCQs per attempt, 180-minute server-synchronized countdown timer, automatic submission on expiry.
  - Prioritizes unseen questions and shuffles both question and option order.
  - Automatic per-answer persistence (`save_answer`), save status indicator, retry before submit, keyboard shortcuts (`←`/`→`, `1`–`4`, `M`, `C`), mobile question grid drawer, and `beforeunload` warning.
  - Instant score, percentage, pass/fail status, topic breakdown, and answer review in original option order.
- **Admin Console (`/admin`, `/admin/users`, `/admin/questions`, `/admin/results`, `/admin/results/[id]`)**:
  - Server-side `requireAdmin()` check before using the secret-key admin client.
  - Overview metrics (candidates, attempts, average score, pass rate) and configurable pass mark.
  - User creation (`createUser`), password resets, and deletion.
  - Question bank search, topic filtering, add/edit/deactivate, safe delete (blocks deleting used questions), and CSV import (`topic,stem,option1,option2,option3,option4,correct,explanation`) with line-by-line validation errors.
  - Results filtering by candidate and date, detailed answer/topic/score-trend inspection, and CSV export.

## Deploy on Vercel

Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` to your Vercel Project Environment Variables and deploy.
