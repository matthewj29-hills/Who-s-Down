# Who's Down

**Events, spontaneous hangs, and campus energy — in one place.**

Who's Down is a full-stack campus social app that helps verified students discover what's happening, rally friends for spontaneous hangouts, and share campus life on a community feed. Built as a single-repo MVP: one Next.js app, one Supabase project, no microservices.

---

## Features

### Events
- Create and browse campus events with categories, RSVPs, and comments
- Public and private events with invite-only access
- Event invites for friends
- Map links for locations

### Who's Down (Live Lobbies)
- Spin up spontaneous hangouts with a title, time window, and location
- Public and private lobbies with friend invites
- Join, comment, and see who's interested
- Hosts can cancel a lobby early; expired lobbies drop off list views automatically

### Campus Feed
- Image posts with upvotes and threaded comments
- Trending on home via post `score`; feed supports recent, top today, week, and all-time

### Social & Trust
- School email verification via configurable campus domains
- Friends, friend requests, and username search
- Reputation scoring tied to community participation
- User profiles with avatars, themes, and public profile pages

### Safety & Admin
- Report content and users
- Admin dashboard: reports, appeals, phrase filter, user management
- Optional Google Perspective API toxicity checks
- Row Level Security (RLS) on all sensitive tables

### Notifications
- In-app notification preferences
- Web Push (VAPID) for real-time alerts
- Email via Resend (optional)

---

## Tech Stack

| Layer | Technologies |
|-------|----------------|
| **Frontend** | [Next.js 14](https://nextjs.org/) (App Router), [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), shadcn-style primitives |
| **Backend** | [Supabase](https://supabase.com/) — Auth, PostgreSQL, Storage, RLS |
| **Forms & validation** | [React Hook Form](https://react-hook-form.com/), [Zod](https://zod.dev/) |
| **Notifications** | [web-push](https://github.com/web-push-libs/web-push), [Resend](https://resend.com/) |

---

## Getting Started

### Prerequisites

- **Node.js 18+**
- **npm**
- A [Supabase](https://supabase.com) project (free tier works)

### 1. Clone & install

```bash
git clone https://github.com/matthewj29-hills/Who-s-Down.git
cd Who-s-Down
npm install
```

### 2. Environment

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase `anon` public key |
| `NEXT_PUBLIC_APP_URL` | Recommended | App URL for links (e.g. `http://localhost:3000`) |
| `PERSPECTIVE_API_KEY` | No | Google Perspective API for toxicity checks |
| `RESEND_API_KEY` | No | Resend API key for email notifications |
| `RESEND_FROM_EMAIL` | No | Sender address for Resend |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | No | Web Push public key (`npx web-push generate-vapid-keys`) |
| `VAPID_PRIVATE_KEY` | No | Web Push private key (server-only) |
| `VAPID_EMAIL` | No | Contact email for VAPID |

Never commit `.env.local` or expose the **service role** key in client code.

### 3. Database & storage

In Supabase **SQL Editor**, run every migration in `supabase/migrations/` **in filename order**:

1. `20250323180000_initial_schema.sql`
2. `20250324120000_friends_and_event_invites.sql`
3. `20250325100000_maps_reputation_lobby_invites.sql`
4. `20250326120000_private_events_interested.sql`
5. `20250327120000_interested_counts_private_lobbies.sql`
6. `20250327130000_recompute_reputation_allow_triggers.sql`
7. `20250327140000_fix_lobby_rls_recursion.sql`
8. `20250327150000_recompute_reputation_no_auth_mismatch.sql`
9. `20250328100000_lobby_invites_inviter_trigger.sql`
10. `20250329000000_fix_event_invites_rls_recursion.sql`
11. `20250329050000_fix_rsvp_upsert_and_private_lobby_join.sql`
12. `20250329100000_moderation_system.sql`
13. `20250329200000_notifications.sql`

Confirm **Storage** has a public bucket named **`campus-media`**. If the migration didn't create it, add the bucket manually as **public** and align policies with the migration's storage section.

### 4. Auth settings

In Supabase → **Authentication → URL configuration**:

- Set **Site URL** to `http://localhost:3000` for local dev
- Add the same URL to **Redirect URLs** if using email confirmation or password reset
- Optional: disable **Confirm email** for faster local testing (re-enable in production)

### 5. Branding & campuses

| File | Purpose |
|------|---------|
| `src/lib/config.ts` | App name, tagline, section labels, default categories |
| `src/lib/institutions.ts` | School picker and allowed email domains on signup |

Add campuses to `institutions.ts` as you onboard schools.

### 6. Seed demo data (optional)

1. Sign up with an email matching a configured domain (see `institutions.ts`).
2. Edit `demo_email` in `supabase/seed.sql` if needed.
3. Run the script in the Supabase **SQL Editor**.

```bash
npm run db:seed   # prints a reminder — SQL is run in Supabase, not via the API
```

### 7. Admin access

Grant yourself admin in the SQL Editor:

```sql
update public.profiles
set is_admin = true
where email = 'you@your-school.edu';
```

Then visit `/admin` to moderate reports, appeals, and users.

### 8. Run locally

```bash
npm run dev
```

| Route | Description |
|-------|-------------|
| [http://localhost:3000](http://localhost:3000) | Marketing landing |
| `/auth/signup`, `/auth/login` | Authentication |
| `/home` | Main app shell (after login) |

---

## Project Structure

```
├── src/
│   ├── app/              # App Router: (app) shell, auth, API routes, legal
│   ├── components/       # Feature UI (events, live, feed, friends, admin, …)
│   ├── hooks/
│   └── lib/              # Config, Supabase clients, moderation, notifications
├── supabase/
│   ├── migrations/       # Postgres schema, RLS, triggers, storage policies
│   └── seed.sql          # Demo content
├── public/
└── scripts/seed.ts
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:seed` | Print instructions for `supabase/seed.sql` |

---

## MVP Scope Notes

- **Images only** for feed and events (no video uploads) to keep scope manageable
- **Lobby ended state**: list views filter `end_at > now()`; hosts can cancel early
- **Organizations** use a lightweight `organization_name` field on events — expandable later

---

## Production Checklist

- [ ] Set production Supabase keys on your host (e.g. Vercel)
- [ ] Enable email confirmation and configure SMTP in Supabase
- [ ] Review RLS and storage policies for your threat model
- [ ] Configure Resend and VAPID keys if using notifications
- [ ] Set `NEXT_PUBLIC_APP_URL` to your production domain
- [ ] Optional: scheduled job to mark expired lobbies as `ended` in the database

---

## Author

**Matthew Hills** — [GitHub @matthewj29-hills](https://github.com/matthewj29-hills)

---

## License

This project is provided as-is for portfolio and educational use. Add a license file if you plan to open-source it formally.
