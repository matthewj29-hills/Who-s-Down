# Content Moderation System

Production-grade, layered moderation for "Who's Down" built on free tools only.

## Architecture

### Layer 1: Phrase Filter (`src/lib/moderation/phrase-filter.ts`)
- In-memory cache of banned phrases (refreshes every 60 seconds)
- Exact-match (case-insensitive) and regex pattern support
- No external dependencies
- Severity levels: `low`, `medium`, `high`
- Graceful degradation: database errors don't block posts

### Layer 2: Toxicity Scoring (`src/lib/moderation/toxicity.ts`)
- Google Perspective API (free tier)
- 0.85+ threshold = block, 0.65-0.84 = flag
- Gracefully degrades if API key not set or request fails

### Layer 3: Moderation Orchestrator (`src/lib/moderation/index.ts`)
- Combines phrase filter + toxicity into single `moderateContent()` call
- Returns: `'allow' | 'flag' | 'block'`
- Fail-open architecture: errors never block posts

### Layer 4: Database Schema (`supabase/migrations/20250329100000_moderation_system.sql`)

**Tables:**
- `banned_phrases` — phrase, is_regex, severity, created_by
- `user_strikes` — warning, restrict_24h, restrict_7d, ban
- `user_blocks` — blocker → blocked (many-to-many)
- `appeals` — users can appeal strikes
- `moderation_log` — audit trail of all actions
- Enhanced `reports` — now tracks priority, status, reviewed_by

**Columns added to existing tables:**
- `profiles.is_restricted`, `restrict_until`, `ban_reason`
- `reports.target_user_id`, `priority`, `status`, `reviewed_by`, `reviewed_at`

**Security functions:**
- `is_user_restricted(uuid)` — check if user is banned/restricted
- `check_user_status(uuid)` → JSON: `{banned, restricted, restrict_until}`
- `get_content_author(target_type, target_id)` — lookup content author for reporting

### Layer 5: Rate Limiting (`src/lib/moderation/rate-limit.ts`)
- In-memory token-bucket style limiter
- Single-process safe (works for dev, small deployments)
- For scaling to multi-process: implement Redis backend
- Usage:
  ```typescript
  const { allowed, retryAfter } = checkRateLimit(userId, "post", 10, 3600);
  if (!allowed) return error(`Try again in ${retryAfter}s`);
  ```

### Layer 6: Admin Dashboard (`src/app/(app)/admin/`)

**5 tabs:**
1. **Reports** — user-submitted reports, filterable by status, actions (warn, restrict, ban)
2. **Users** — search by username/email, view/manage strikes, restrictions, bans
3. **Appeals** — pending appeals with user messages, approve/deny
4. **Phrases** — add/remove banned phrases, configure severity + regex
5. **Settings** — (placeholder for future config)

All actions log to `moderation_log` for audit trail.

### Layer 7: User Blocking (`src/components/profile/block-button.tsx`)
- Users can block other users
- Show BlockButton on profile pages (skip if viewing own profile)
- Stored in `user_blocks` table

## Setup

### 1. Database Migration
Run the migration:
```bash
npx supabase migration up
# Or paste contents of supabase/migrations/20250329100000_moderation_system.sql
#  into Supabase Dashboard SQL Editor
```

### 2. Environment
Add to `.env.local`:
```
# Optional: Google Perspective API for toxicity detection
PERSPECTIVE_API_KEY=your_api_key_here
```

To get `PERSPECTIVE_API_KEY`:
1. Go https://perspectiveapi.com/
2. Click "Get Started"
3. Enable "Comment Analyzer API" in Google Cloud Console
4. Create API key (free tier: 1000 requests/day)

If you skip this, phrase filter still works (toxicity scoring disabled).

### 3. Types
Generate full TypeScript types (optional but recommended):
```bash
npx supabase gen types typescript \
  --project-id YOUR_PROJECT_ID \
  --schema public > src/lib/supabase/types.ts
```

Or use the stub in `src/lib/supabase/types.ts` (pre-configured).

## Usage

### Moderate Content on Post/Comment Submit
```typescript
import { moderateContent } from "@/lib/moderation";

export async function submitPost(text: string, ...) {
  const supabase = await createClient();

  const moderation = await moderateContent(supabase, text);

  if (moderation.action === "block") {
    return { error: moderation.reason };
  }

  if (moderation.action === "flag") {
    // Create a report for admin review
    await supabase.from("reports").insert({
      target_type: "feed_post",
      target_id: postId,
      target_user_id: authorId,
      reason: "auto_flagged",
      details: moderation.reason,
      status: "pending",
      priority: 1,
    });
  }

  // Create post...
}
```

### Apply Rate Limiting
```typescript
import { checkRateLimit } from "@/lib/moderation/rate-limit";

// In server action for post submission
const { allowed, retryAfter } = checkRateLimit(userId, "post", 10, 3600);
if (!allowed) {
  return { error: `Slow down. Try again in ${retryAfter}s` };
}
```

### Check User Restriction
```typescript
import { isUserRestricted } from "@/lib/supabase/server";

const supabase = await createClient();

// Quick boolean check
const restricted = await supabase.rpc("is_user_restricted", { p_user: userId });

// Full status JSON
const status = await supabase.rpc("check_user_status", { p_user: userId });
// Returns: { banned: bool, restricted: bool, restrict_until: timestamp|null }
```

## Admin Actions

All in `src/app/(app)/admin/moderation-actions.ts`:

- `getReportQueue(status?)` — fetch paginated reports
- `dismissReport(id)` — mark as dismissed
- `hideContentAndWarn(reportId, targetType, targetId, userId)` — hide content, issue warning strike
- `restrictUser(userId, type, notes?)` — 24h or 7d restriction
- `banUser(userId, reason)` — permanent ban
- `unbanUser(userId, reason?)` — remove ban
- `getUserStrikes(userId)` — fetch user's strike history
- `getAppeals(status?)` — fetch appeals (pending/approved/denied)
- `reviewAppeal(appealId, approved, notes?)` — approve/deny appeal

All return `{success, error?}` (safe for client-side).

## RLS (Row-Level Security)

All moderation tables have RLS enabled:
- `banned_phrases` — authenticated users can SELECT, admins can manage
- `user_strikes` — users see own, admins see all
- `user_blocks` — users manage own blocks
- `appeals` — users see own, admins see all
- `moderation_log` — admins only

Enforcement happens at the database level (safe).

## Audit Trail

Every admin action logs to `moderation_log`:
- `action` — "hide_and_warn", "restrict_24h", "ban_user", etc.
- `target_type`, `target_id` — what was actioned (report, user, etc.)
- `target_user_id` — the user being actioned
- `moderator_id` — who performed the action (null = system auto)
- `notes` — optional context
- `created_at` — timestamp

Query audit log:
```sql
select * from moderation_log
where target_user_id = 'user-uuid'
order by created_at desc;
```

## Graceful Degradation

**Core principle:** Moderation failures never break the app.

- Database unavailable → allow content (phrase cache or defaults)
- Perspective API timeout → skip toxicity, use phrase filter only
- Missing API key → phrase filter still works
- Invalid regex pattern → skip that phrase
- RLS failure → handled by Supabase auth layer

All errors logged to `console.error()` for debugging.

## Multi-Process Scaling

Current implementation uses in-memory cache (works for single-process deployments like Vercel).

For multi-process scaling (multiple servers), implement Redis-backed cache:
1. Replace `phraseCache` Map with Redis HGETALL
2. Replace `limitStore` Map with Redis rate limit keys
3. Use TTL commands (Redis EXPIRE, HGETALL)

See `src/lib/moderation/rate-limit.ts` comments for guidance.

## Testing

### Manual Test: Phrase Filter
1. Go to Admin → Phrases
2. Add phrase: "test_banned" severity "high"
3. Try posting content with "test_banned"
4. Post should be blocked

### Manual Test: Toxicity (if API key set)
1. Try posting highly toxic content
2. Should be blocked or flagged (depends on score)

### Manual Test: Strike System
1. Go to Admin → Reports
2. Create test report
3. Click "Hide & Warn"
4. Check Reports → Users → search user → see strike
5. Strikes expire automatically (restrict_until)

### Manual Test: Appeals
1. User with restriction goes to profile
2. Sees appeal form (future: implement UI)
3. Submits appeal
4. Admin → Appeals tab sees it
5. Admin approves → user's strike removed, restriction lifted

## Future Enhancements

- [ ] User-facing appeal form (currently admin-only via DB)
- [ ] Real-time notification when restricted
- [ ] Automate expiration: cron job to unban users when expires_at passes
- [ ] ML model for toxicity (replace Perspective API later)
- [ ] Spam detection (repeated similar posts)
- [ ] CSAM filtering (mandatory for real deployments)
- [ ] Custom escalation rules (X strikes = ban)

## Support

See `src/lib/moderation/*.ts` for implementation details.
Database schema: `supabase/migrations/20250329100000_moderation_system.sql`
Admin UI: `src/app/(app)/admin/tabs/*.tsx`
