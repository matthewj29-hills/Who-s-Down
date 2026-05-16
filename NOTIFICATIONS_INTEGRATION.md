# Notifications System — Integration Checklist

## Quick Start

### Step 1: Run Database Migration
```bash
# Copy contents of: supabase/migrations/20250329200000_notifications.sql
# Paste into Supabase Dashboard → SQL Editor → Run
```

Creates 3 new tables:
- `notification_preferences` (one per user, auto-created on first access)
- `push_subscriptions` (browser push endpoints)
- `notification_log` (audit trail)

### Step 2: Install Dependencies
```bash
npm install
# Adds: resend@^4.0.0, web-push@^3.6.7
```

### Step 3: Generate VAPID Keys
```bash
npx web-push generate-vapid-keys
```

Output will show:
```
Public Key: BCxxxxxxxxxxxxx
Private Key: xxxxxxxxxxxxxxxx
```

### Step 4: Set Environment Variables
Add to `.env.local`:

```bash
# Resend (email notifications)
# Sign up FREE at https://resend.com/ (no credit card)
RESEND_API_KEY=re_xxxxxxxxxxxxx
RESEND_FROM_EMAIL=noreply@whos-down.com

# Web Push (VAPID keys from step 3)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BCxxxxxxxxxxxxx
VAPID_PRIVATE_KEY=xxxxxxxxxxxxxxxx
VAPID_EMAIL=support@whos-down.com

# Optional: for email template links
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 5: Verify Setup
- AppShell already imports PushSetup ✓
- Profile edit page already renders NotificationPreferences ✓
- API routes already created ✓

**You're ready!** Go to `Profile → Edit → Notifications` to test.

---

## Where to Call Trigger Functions

Trigger functions send notifications when events occur. Call from **server actions** in your event handlers:

### Event: Friend Request Sent
**File:** (wherever you handle friend request creation)

```typescript
"use server";
import { notifyFriendRequest } from "@/lib/notifications/triggers";

export async function sendFriendRequest(toUserId: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... insert into friend_requests table ...

  // Notify recipient
  await notifyFriendRequest(supabase, toUserId, user.full_name);
}
```

### Event: Friend Request Accepted
```typescript
"use server";
import { notifyFriendAccepted } from "@/lib/notifications/triggers";

export async function acceptFriendRequest(fromUserId: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... update friend_requests table ...

  // Notify the person who sent the request
  await notifyFriendAccepted(supabase, fromUserId, user.full_name);
}
```

### Event: Event Invite
```typescript
"use server";
import { notifyEventInvite } from "@/lib/notifications/triggers";

export async function inviteUserToEvent(userId: string, eventId: string) {
  const supabase = await createClient();

  // ... insert into event_invites table (or similar) ...

  const { data: event } = await supabase
    .from("events")
    .select("title")
    .eq("id", eventId)
    .single();

  await notifyEventInvite(supabase, userId, event.title, eventId);
}
```

### Event: Lobby Invite
```typescript
"use server";
import { notifyLobbyInvite } from "@/lib/notifications/triggers";

export async function inviteUserToLobby(userId: string, lobbyId: string) {
  const supabase = await createClient();

  const { data: lobby } = await supabase
    .from("live_lobbies")
    .select("title")
    .eq("id", lobbyId)
    .single();

  await notifyLobbyInvite(supabase, userId, lobby.title, lobbyId);
}
```

### Event: Event Comment
```typescript
"use server";
import { notifyEventComment } from "@/lib/notifications/triggers";

export async function commentOnEvent(eventId: string, body: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... insert into event_comments table ...

  // Notify event host
  const { data: event } = await supabase
    .from("events")
    .select("host_user_id")
    .eq("id", eventId)
    .single();

  await notifyEventComment(supabase, event.host_user_id, user.full_name, eventId);
}
```

### Event: Feed Post Comment
```typescript
"use server";
import { notifyPostComment } from "@/lib/notifications/triggers";

export async function commentOnPost(postId: string, body: string) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  // ... insert into feed_comments table ...

  // Notify post author
  const { data: post } = await supabase
    .from("feed_posts")
    .select("author_user_id")
    .eq("id", postId)
    .single();

  await notifyPostComment(supabase, post.author_user_id, user.full_name, postId);
}
```

### Event: Event/Lobby Starting Soon (Scheduled)

For "starting soon" notifications (10 minutes before), you need a **scheduled job**. Options:

#### Option A: External Cron Job (EasyCron)
1. Create an API endpoint:
   ```typescript
   // src/app/api/cron/event-reminders/route.ts
   export async function GET(request: NextRequest) {
     if (request.headers.get("Authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
     }

     const supabase = await createClient();
     const now = new Date();
     const in10Min = new Date(now.getTime() + 10 * 60000);

     // Find events starting in next 10 minutes
     const { data: events } = await supabase
       .from("events")
       .select("id, title, event_date, start_time")
       .gte("created_at", new Date(now.getTime() - 1000 * 60 * 60)) // within last hour
       .eq("status", "upcoming");

     for (const event of events || []) {
       // Check if event is ~10 minutes away
       const eventTime = new Date(`${event.event_date}T${event.start_time}`);
       if (Math.abs(eventTime.getTime() - in10Min.getTime()) < 2 * 60000) {
         // Get all RSVPs for this event
         const { data: rsvps } = await supabase
           .from("event_rsvps")
           .select("user_id")
           .eq("event_id", event.id)
           .eq("status", "going");

         for (const rsvp of rsvps || []) {
           await notifyEventStartingSoon(supabase, rsvp.user_id, event.title, event.id);
         }
       }
     }

     return NextResponse.json({ success: true });
   }
   ```

2. Set up cron job at https://www.easycron.com:
   - URL: `https://yourapp.com/api/cron/event-reminders`
   - Header: `Authorization: Bearer YOUR_CRON_SECRET`
   - Schedule: Every 5 minutes

#### Option B: Vercel Cron Jobs (Next.js 14)
```typescript
// src/app/api/cron/event-reminders/route.ts
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ... same logic as above ...

  return NextResponse.json({ success: true });
}
```

Then in `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/event-reminders",
    "schedule": "*/5 * * * *"
  }]
}
```

---

## How to Test

### 1. Test Email Notifications

**Without RESEND_API_KEY set:**
- In dev mode, emails log to console
- In prod mode, silently skipped
- Check `notification_log` table

**With RESEND_API_KEY set:**
- Emails sent to real address
- Check Resend dashboard for delivery status
- Check `notification_log` table for status

```typescript
// In a server action or API route, test directly:
import { dispatchNotification } from "@/lib/notifications/dispatch";

await dispatchNotification(supabase, userId, "friend_request_received", {
  actorName: "John Doe",
  resourceUrl: "/friends",
});
```

Then check the database:
```sql
SELECT * FROM notification_log ORDER BY created_at DESC LIMIT 5;
```

### 2. Test Web Push Notifications

1. Go to `/profile/edit`
2. Scroll to "Notifications" section
3. Click "Enable Push Notifications"
4. Browser will ask for permission — **allow it**
5. You should see a success message
6. Check `push_subscriptions` table:
   ```sql
   SELECT * FROM push_subscriptions WHERE user_id = 'your-uuid';
   ```

To trigger a test push:
```typescript
import { dispatchNotification } from "@/lib/notifications/dispatch";

await dispatchNotification(supabase, userId, "event_invite_received", {
  resourceTitle: "Coffee Meetup",
  resourceId: "event-uuid",
  resourceUrl: "/events/event-uuid",
});
```

### 3. Test User Preferences UI

1. Go to `/profile/edit`
2. See the "Notifications" card
3. Toggle individual event types on/off
4. Click "Save Preferences"
5. Verify in database:
   ```sql
   SELECT * FROM notification_preferences WHERE user_id = 'your-uuid';
   ```

---

## Debugging

### Check Notification Logs
```sql
-- All notifications for a user
SELECT * FROM notification_log
WHERE user_id = 'user-uuid'
ORDER BY created_at DESC;

-- Failed sends
SELECT * FROM notification_log
WHERE status = 'failed'
ORDER BY created_at DESC;

-- Count by event type
SELECT event_type, status, COUNT(*)
FROM notification_log
GROUP BY event_type, status;
```

### Check User Preferences
```sql
SELECT * FROM notification_preferences
WHERE user_id = 'user-uuid';
```

### Check Push Subscriptions
```sql
SELECT user_id, endpoint, created_at
FROM push_subscriptions
WHERE user_id = 'user-uuid';
```

### Check Console Logs
In development, email and push both log to console:
```
📧 [DEV] Would send email to: user@example.com
   Subject: Someone sent you a friend request
   HTML: <html>...</html>...
```

---

## Environment Variables Summary

| Variable | Type | Required | Source |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Supabase → Settings → API |
| `RESEND_API_KEY` | Secret | No | resend.com → API Keys |
| `RESEND_FROM_EMAIL` | Config | No | Any verified email in Resend |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public | No | `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Secret | No | `npx web-push generate-vapid-keys` |
| `VAPID_EMAIL` | Config | No | Your email address |
| `NEXT_PUBLIC_APP_URL` | Config | No | Your app domain (for email links) |

---

## Costs

| Service | Free Tier | Cost |
|---|---|---|
| Resend | 3,000 emails/month, 100/day | $20/mo (Pro) |
| Web Push (VAPID) | Unlimited | $0 |
| Supabase (Database) | 500MB, generous free tier | $25/mo (Pro) |

**Total: $0 unless you exceed email limits**

If you exceed Resend's 3,000 emails/month:
1. Implement daily digest aggregation
2. Upgrade to Resend Pro ($20/mo)
3. Switch to SendGrid (free 100/day)

---

## Files Created

**Migrations:**
- `supabase/migrations/20250329200000_notifications.sql`

**Services:**
- `src/lib/notifications/email.ts`
- `src/lib/notifications/push.ts`
- `src/lib/notifications/dispatch.ts`
- `src/lib/notifications/triggers.ts`
- `src/lib/notifications/templates.ts`
- `src/lib/notifications/vapid-keys.ts`
- `src/lib/notifications/types.ts`

**Components:**
- `src/components/notifications/notification-preferences.tsx`
- `src/components/notifications/push-setup.tsx`

**API Routes:**
- `src/app/api/push/subscribe/route.ts`
- `src/app/api/push/unsubscribe/route.ts`
- `src/app/api/notifications/preferences/route.ts`

**Service Worker:**
- `public/sw.js`

**Documentation:**
- `NOTIFICATIONS.md` (comprehensive guide)
- `NOTIFICATIONS_INTEGRATION.md` (this file)

**Modified:**
- `src/app/(app)/profile/edit/page.tsx` (added NotificationPreferences)
- `src/components/app-shell.tsx` (added PushSetup)
- `package.json` (added resend, web-push)
- `.env.example` (added notification vars)

---

## Next Steps

1. Run the database migration
2. `npm install`
3. Generate VAPID keys
4. Add environment variables to `.env.local`
5. Test at `/profile/edit → Notifications`
6. Integrate trigger calls into your server actions
7. (Optional) Set up scheduled cron job for "starting soon" notifications

Done! Your notifications system is ready for production.
