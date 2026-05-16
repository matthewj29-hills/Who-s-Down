# Who's Down — Campus MVP

Full-stack college campus social app: **Events**, **Who's Down** (live lobbies), and **Campus Feed**. Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind**, **shadcn/ui-style primitives**, and **Supabase** (Auth, Postgres, Storage, RLS).

## Prerequisites

- Node.js 18+
- npm
- A [Supabase](https://supabase.com) project (free tier is fine)

## 1. Install

```bash
npm install
```

## 2. Environment

Copy `.env.example` to `.env.local` and set:

| Variable | Where to find it |
|----------|------------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → `anon` `public` key |

Never commit `.env.local` or expose the **service role** key in client code.

## 3. Database & storage

1. In Supabase, open **SQL Editor**.
2. Paste and run the migration files in order:  
   - `supabase/migrations/20250323180000_initial_schema.sql`  
   - `supabase/migrations/20250324120000_friends_and_event_invites.sql` (friends + event invites)  
   - `supabase/migrations/20250325100000_maps_reputation_lobby_invites.sql` (maps, reputation, lobby invites)
3. Confirm **Storage** has a public bucket named **`campus-media`** (the migration inserts it). If the bucket insert fails in your project, create `campus-media` manually as **public**, then ensure policies match the migration’s storage section.

## 4. Auth settings

- **Authentication → URL configuration**: set **Site URL** to `http://localhost:3000` for local dev.
- Add the same to **Redirect URLs** if you use email confirmation or password reset.
- Optional: disable “Confirm email” for faster local testing (enable in production).

## 5. Branding & institutions

Edit `src/lib/config.ts`:

- `APP_NAME`, `PRODUCT_SUBTITLE` (neutral line under the logo)
- Section labels: `EVENTS_LABEL`, `LIVE_LABEL`, `FEED_LABEL`
- Default categories for events, lobbies, and feed

**Schools / email domains** live in `src/lib/institutions.ts` (picker on signup). Add rows as you onboard campuses. For stricter enforcement, add a Supabase Auth hook or Edge Function later.

## 6. Seed demo data

1. Sign up once with an email matching your configured domain (e.g. `demo@wfu.edu`).
2. Open `supabase/seed.sql`, change `demo_email` if needed.
3. Run the script in the **SQL Editor**.

Optional: `npm run db:seed` prints a reminder (the app does not run raw SQL over the API by default).

## 7. Make yourself an admin

In SQL Editor:

```sql
update public.profiles
set is_admin = true
where email = 'you@wfu.edu';
```

Then open `/admin` to moderate reports.

## 8. Run locally

```bash
npm run dev
```

- Marketing landing: [http://localhost:3000](http://localhost:3000)  
- After login you’re redirected to `/home` with the main shell.

## Project structure (high level)

| Path | Purpose |
|------|---------|
| `src/app/` | App Router pages: `(app)` authenticated shell, `auth/*`, landing `/` |
| `src/lib/config.ts` | Branding, labels, categories |
| `src/lib/supabase/` | Browser + server Supabase clients, middleware session refresh |
| `src/components/ui/` | shadcn-style UI primitives |
| `src/components/*` | Feature components (events, live, feed, profile, admin) |
| `supabase/migrations/` | Postgres schema, RLS, triggers, storage policies |
| `supabase/seed.sql` | Demo content |

## MVP notes

- **Video uploads** are not included (images only for feed/events) to keep scope small.
- **Lobby “ended”** state: list views filter `end_at > now()`; hosts can **Cancel lobby** to end early.
- **Trending** on home uses `score` on feed posts; feed page supports recent / top today / week / all time.
- **Organizations** are a light `organization_name` field on events; you can grow this later.

## Production checklist

- [ ] Replace placeholder env vars with production Supabase keys  
- [ ] Tighten Auth settings, enable email confirmation, configure SMTP  
- [ ] Review RLS and storage policies for your threat model  
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL` / keys in your host (Vercel, etc.)  
- [ ] Optional: scheduled job to mark expired lobbies `ended` in the database  

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run db:seed` | Prints how to run `supabase/seed.sql` |

---

Built as a single-repo MVP: one Next.js app, one Supabase project, no microservices.
