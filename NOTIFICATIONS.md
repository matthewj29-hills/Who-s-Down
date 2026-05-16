# Notifications System

Production-grade notifications system for Who's Down using Resend (email) and VAPID (web push). **$0 budget** — all free services.

## Architecture

### Database Schema

Three new tables added via migration `20250329200000_notifications.sql`:

1. **notification_preferences** — Per-user notification settings
   - One row per authenticated user
   - Global toggles: `email_enabled`, `push_enabled`
   - Per-event-type toggles: `{eventType}_email`, `{eventType}_push`
   - Auto-created on first access via RPC function

2. **push_subscriptions** — Browser push endpoints
   - Stores `endpoint`, `p256dh`, `auth` (encryption keys)
   - Unique constraint: one subscription per user+endpoint (handles browser refresh)
   - RLS: users see only their own

3. **notification_log** — Audit trail
   - Logs every send attempt: `sent`, `failed`, or `skipped`
   - Includes error messages for debugging
   - RLS: users see own, admins see all

### Services

#### Email Service
**File:** `src/lib/notifications/email.ts`

- Uses Resend SDK (free tier: 3,000 emails/month, 100/day)
- Gracefully degrades if `RESEND_API_KEY` is not set
- In development, logs to console instead of sending
- Never throws — all errors caught and logged

```typescript
import { sendEmail } from "@/lib/notifications/email";

const result = await sendEmail(
  "user@example.com",
  "Subject",
  "<html>...</html>"
);
// { success: true, error?: string }
```

#### Web Push Service
**File:** `src/lib/notifications/push.ts`

- Uses `web-push` npm package + VAPID keys (completely free)
- Gracefully degrades if VAPID keys not configured
- Handles one subscription at a time; caller loops over multiple
- Never throws — logs errors, returns `{ success: boolean }`

```typescript
import { sendPushNotification } from "@/lib/notifications/push";

const result = await sendPushNotification(subscription, {
  title: "Notification Title",
  body: "Notification body",
  url: "/path/to/navigate",
});
```

#### Notification Dispatcher
**File:** `src/lib/notifications/dispatch.ts`

- Central router: `dispatchNotification(supabase, userId, eventType, payload)`
- Fetches user preferences and email from database
- Auto-creates default preferences if missing
- Runs email and push in parallel (Promise.all)
- Logs all attempts to `notification_log` table
- **Never throws** — all errors caught and logged

```typescript
import { dispatchNotification } from "@/lib/notifications/dispatch";

await dispatchNotification(supabase, userId, "friend_request_received", {
  actorName: "Alex",
  resourceUrl: "/friends",
});
```

#### Trigger Functions
**File:** `src/lib/notifications/triggers.ts`

Named helper functions for each event type. Call these from server actions:

```typescript
import { notifyFriendRequest } from "@/lib/notifications/triggers";

await notifyFriendRequest(supabase, toUserId, "John Doe");
```

Available triggers:
- `notifyFriendRequest(supabase, toUserId, fromUserName)`
- `notifyFriendAccepted(supabase, toUserId, acceptorName)`
- `notifyEventInvite(supabase, toUserId, eventTitle, eventId)`
- `notifyLobbyInvite(supabase, toUserId, lobbyTitle, lobbyId)`
- `notifyEventStartingSoon(supabase, toUserId, eventTitle, eventId)`
- `notifyLobbyStartingSoon(supabase, toUserId, lobbyTitle, lobbyId)`
- `notifyPostComment(supabase, toUserId, commenterName, postId)`
- `notifyEventComment(supabase, toUserId, commenterName, eventId)`

### UI Components

#### NotificationPreferences
**File:** `src/components/notifications/notification-preferences.tsx`

Client component in `src/app/(app)/profile/edit/page.tsx`.

Features:
- "Enable Push Notifications" button (triggers browser permission + subscription)
- Per-event-type toggles for Email and Push channels
- Syncs with API routes

API routes:
- `GET /api/notifications/preferences` — Fetch user's settings (auto-creates defaults)
- `PUT /api/notifications/preferences` — Update settings

#### PushSetup
**File:** `src/components/notifications/push-setup.tsx`

Invisible component that registers the service worker. Added to `AppShell`.

#### Service Worker
**File:** `public/sw.js`

Handles:
- `push` events — shows browser notification with title/body/icon
- `notificationclick` events — opens URL in window or tab

### API Routes

#### POST /api/push/subscribe
Saves browser push subscription to `push_subscriptions` table.

Body:
```json
{
  "subscription": {
    "endpoint": "...",
    "keys": {"p256dh": "...", "auth": "..."}
  },
  "userAgent": "Mozilla/5.0..."
}
```

#### DELETE /api/push/unsubscribe
Removes subscription by endpoint.

Body:
```json
{"endpoint": "..."}
```

## Event Types

All individually toggleable per user:

1. **friend_request_received** — Someone sent you a friend request
2. **friend_request_accepted** — Your request was accepted
3. **event_invite_received** — You were invited to an event
4. **lobby_invite_received** — You were invited to a live lobby
5. **event_starting_soon** — Event you RSVPd to starts in 10 minutes
6. **lobby_starting_soon** — Lobby you joined starts in 10 minutes
7. **comment_on_your_post** — Someone commented on your feed post
8. **comment_on_your_event** — Someone commented on your event

## Setup

### 1. Database Migration

Run the migration in Supabase:
```bash
# Copy-paste contents of supabase/migrations/20250329200000_notifications.sql
# into Supabase → SQL Editor and run
```

### 2. Install Dependencies

```bash
npm install resend web-push
```

### 3. Generate VAPID Keys

```bash
npx web-push generate-vapid-keys
```

Output:
```
Public Key: [copy to NEXT_PUBLIC_VAPID_PUBLIC_KEY]
Private Key: [copy to VAPID_PRIVATE_KEY]
```

### 4. Environment Variables

Add to `.env.local`:

```bash
# Resend (email)
RESEND_API_KEY=re_xxxxx
RESEND_FROM_EMAIL=noreply@whos-down.com

# VAPID (web push)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BCxxxxx
VAPID_PRIVATE_KEY=xxxxx
VAPID_EMAIL=support@whos-down.com

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Update AppShell

`src/components/app-shell.tsx` imports `PushSetup` and renders it. ✓ Already done.

### 6. Add to Profile Edit Page

`src/app/(app)/profile/edit/page.tsx` imports and renders `NotificationPreferences`. ✓ Already done.

## Integration Guide

### When to Call Triggers

Call trigger functions from **server actions** when events occur:

#### Friend Request
```typescript
// src/app/actions/friends.ts
"use server";
import { notifyFriendRequest } from "@/lib/notifications/triggers";

export async function sendFriendRequest(toUserId: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... insert friend request into DB ...

  // Notify recipient
  await notifyFriendRequest(supabase, toUserId, user.full_name);
}
```

#### Event Invite
```typescript
export async function inviteUserToEvent(userId: string, eventId: string) {
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("title")
    .eq("id", eventId)
    .single();

  // ... insert invite into DB ...

  await notifyEventInvite(supabase, userId, event.title, eventId);
}
```

#### Event Comment
```typescript
export async function commentOnEvent(eventId: string, body: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... insert comment into DB ...

  const { data: event } = await supabase
    .from("events")
    .select("host_user_id")
    .eq("id", eventId)
    .single();

  // Notify event host
  await notifyEventComment(supabase, event.host_user_id, user.full_name, eventId);
}
```

For **scheduled reminders** (event/lobby starting soon), use a cron job or external service like EasyCron:
- Query `event_rsvps` and `lobby_participants` 10 minutes before start time
- Call `notifyEventStartingSoon` / `notifyLobbyStartingSoon`

## Testing

### Email Testing

1. Set `RESEND_API_KEY` to your Resend API key
2. In development, emails also log to console
3. Check `/api/notifications/preferences` and notification_log table for send status

### Push Testing

1. Go to `Profile → Edit → Notifications`
2. Click "Enable Push Notifications"
3. Browser will request permission
4. Once enabled, can test by calling `dispatchNotification` from server action

To test locally without VAPID keys:
- Leave `VAPID_PRIVATE_KEY` empty
- Push notifications will silently skip (graceful degradation)
- Email will still work

### Viewing Logs

```sql
select * from public.notification_log order by created_at desc limit 20;
```

Columns: `id`, `user_id`, `event_type`, `channel` ('email'|'push'), `status`, `error`, `created_at`

## Graceful Degradation

All services degrade gracefully if misconfigured:

| Missing Config | Behavior |
|---|---|
| `RESEND_API_KEY` | Email logging (dev) or silent skip (prod) |
| `VAPID_*` keys | Push notifications silently skipped |
| Push browser permission | User chooses to enable/disable |
| No email on user profile | Email skipped, logged as "No email on file" |

## Resend Free Tier Limits

- 3,000 emails/month
- 100 emails/day
- Sandbox mode with custom domain (after verification)
- Unlimited transactional emails

If you exceed limits, upgrade to Resend Pro ($20/month) or implement daily digest aggregation.

## Debugging

Check console logs and notification_log table:

```sql
-- Recent failures
select * from notification_log
where status = 'failed'
order by created_at desc;

-- By event type
select event_type, status, count(*)
from notification_log
group by event_type, status;

-- User's preferences
select * from notification_preferences
where user_id = 'user-uuid';

-- User's push subscriptions
select user_id, endpoint, user_agent, created_at
from push_subscriptions
where user_id = 'user-uuid';
```

## Security

- **RLS enforced** on all tables — users see only their own data
- **VAPID public key** is client-side only (NEXT_PUBLIC_ prefix)
- **VAPID private key** is server-only (never sent to client)
- **Resend API key** is server-only
- Email templates are clean HTML, no inline images
- No PII in push notification bodies (title/body shown in lock screen)

## Future Enhancements

- Digest emails (daily/weekly aggregation)
- In-app notification bell with counter
- Do Not Disturb scheduling
- Notification frequency caps
- User-configurable quiet hours
- SMS via Twilio (paid)
- Slack/Discord webhooks for events

## Files Added/Modified

### New Files
- `supabase/migrations/20250329200000_notifications.sql`
- `src/lib/notifications/email.ts`
- `src/lib/notifications/templates.ts`
- `src/lib/notifications/vapid-keys.ts`
- `src/lib/notifications/push.ts`
- `src/lib/notifications/dispatch.ts`
- `src/lib/notifications/triggers.ts`
- `src/lib/notifications/types.ts`
- `src/app/api/push/subscribe/route.ts`
- `src/app/api/push/unsubscribe/route.ts`
- `src/app/api/notifications/preferences/route.ts`
- `src/components/notifications/notification-preferences.tsx`
- `src/components/notifications/push-setup.tsx`
- `public/sw.js`

### Modified Files
- `src/app/(app)/profile/edit/page.tsx` — Added NotificationPreferences
- `src/components/app-shell.tsx` — Added PushSetup
- `package.json` — Added resend, web-push
- `.env.example` — Added notification env vars

## Support

For issues:
1. Check `notification_log` table for send status
2. Verify `RESEND_API_KEY` and VAPID keys are set
3. Ensure database migration ran successfully
4. Check browser console for service worker errors
5. Verify RLS policies allow user access
