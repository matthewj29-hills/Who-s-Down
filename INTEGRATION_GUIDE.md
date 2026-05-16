# Moderation System Integration Guide

This guide shows how to integrate the moderation system into existing post/comment creation flows.

## Quick Start

1. **Run the migration** (one-time):
   ```bash
   npx supabase migration up
   # Or paste supabase/migrations/20250329100000_moderation_system.sql into Supabase Dashboard
   ```

2. **Set environment** (optional but recommended):
   ```bash
   # .env.local
   PERSPECTIVE_API_KEY=your_api_key_from_perspectiveapi.com
   ```

3. **Import moderation utilities** in your server actions:
   ```typescript
   import { moderateContent } from "@/lib/moderation";
   import { checkRateLimit } from "@/lib/moderation/rate-limit";
   ```

## Pattern 1: Content Moderation on Post Submit

### Feed Post
```typescript
"use server";

import { moderateContent } from "@/lib/moderation";
import { createClient } from "@/lib/supabase/server";

export async function submitFeedPost(
  authorId: string,
  bodyText: string,
  // ... other params
) {
  const supabase = await createClient();

  // Check moderation
  const moderation = await moderateContent(supabase, bodyText);

  if (moderation.action === "block") {
    return {
      error: "Content violates community guidelines: " + moderation.reason,
    };
  }

  // Create post
  const { data: post, error } = await supabase
    .from("feed_posts")
    .insert({
      author_user_id: authorId,
      body_text: bodyText,
      is_hidden: moderation.action === "flag", // Hide if flagged
      // ... other fields
    })
    .select()
    .single();

  if (error) throw error;

  // Log flagged content for admin review
  if (moderation.action === "flag") {
    await supabase.from("reports").insert({
      target_type: "feed_post",
      target_id: post.id,
      target_user_id: authorId,
      reason: "auto_flagged",
      details: moderation.reason,
      status: "pending",
      priority: 0,
    });
  }

  return { success: true, post };
}
```

### Event Comment
```typescript
"use server";

import { moderateContent } from "@/lib/moderation";

export async function submitEventComment(
  eventId: string,
  userId: string,
  body: string
) {
  const supabase = await createClient();

  // Rate limit first (per user, per event)
  const { allowed, retryAfter } = checkRateLimit(userId, `event:${eventId}`, 20, 3600);
  if (!allowed) {
    return { error: `Slow down. Try again in ${retryAfter}s` };
  }

  // Moderate content
  const moderation = await moderateContent(supabase, body);

  if (moderation.action === "block") {
    return { error: moderation.reason };
  }

  // Create comment
  const { data: comment, error } = await supabase
    .from("event_comments")
    .insert({
      event_id: eventId,
      user_id: userId,
      body,
      is_hidden: moderation.action === "flag",
    })
    .select()
    .single();

  if (error) throw error;

  if (moderation.action === "flag") {
    await supabase.from("reports").insert({
      target_type: "event_comment",
      target_id: comment.id,
      target_user_id: userId,
      reason: "auto_flagged",
      details: moderation.reason,
      status: "pending",
      priority: 0,
    });
  }

  return { success: true, comment };
}
```

## Pattern 2: Rate Limiting

Apply rate limiting to prevent abuse:

```typescript
import { checkRateLimit } from "@/lib/moderation/rate-limit";

// Limit: 10 posts per hour per user
const { allowed, retryAfter } = checkRateLimit(userId, "post", 10, 3600);

if (!allowed) {
  return {
    error: `You're posting too fast. Try again in ${retryAfter} seconds.`,
  };
}

// Limit: 30 comments per hour per user
const { allowed: commentAllowed, retryAfter: commentRetry } = checkRateLimit(
  userId,
  "comment",
  30,
  3600
);

if (!commentAllowed) {
  return {
    error: `Too many comments. Try again in ${commentRetry} seconds.`,
  };
}
```

## Pattern 3: Check User Restrictions

Before allowing user actions, check if they're restricted/banned:

```typescript
import { createClient } from "@/lib/supabase/server";

export async function checkUserCanPost(userId: string) {
  const supabase = await createClient();

  // Get user status
  const { data, error } = await supabase.rpc("check_user_status", {
    p_user: userId,
  });

  if (data.banned) {
    return { error: "Your account has been banned." };
  }

  if (data.restricted) {
    const untilDate = new Date(data.restrict_until);
    return {
      error: `Your account is restricted until ${untilDate.toLocaleString()}`,
    };
  }

  return { allowed: true };
}

// Usage in server action:
export async function submitPost(...) {
  const restriction = await checkUserCanPost(userId);
  if (!restriction.allowed) return restriction;

  // ... rest of submission
}
```

## Pattern 4: User Blocking

Add block button to profile pages:

```typescript
// In profile page component (Server Component)
import { BlockButton } from "@/components/profile/block-button";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage({ params: { username } }) {
  const supabase = await createClient();
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,username")
    .eq("username", username)
    .single();

  return (
    <div>
      <h1>{profile.username}</h1>

      {/* Show block button if not viewing own profile */}
      {currentUser?.id !== profile.id && (
        <BlockButton blocker={currentUser!.id} blocked={profile.id} />
      )}
    </div>
  );
}
```

## Pattern 5: Auto-Hiding Content

Automatically hide content pending review when flagged:

```typescript
const moderation = await moderateContent(supabase, text);

if (moderation.action === "flag") {
  // Create post but hide it
  const { data: post } = await supabase
    .from("feed_posts")
    .insert({
      is_hidden: true, // Hidden pending review
      // ... other fields
    })
    .select()
    .single();

  // Notify user
  toast({
    title: "Post under review",
    description: "Your post is being reviewed by moderators.",
  });
}
```

## Pattern 6: Appeal System (Future User-Facing)

Eventually implement appeal form in user settings/profile:

```typescript
// Future: src/components/appeal-form.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/hooks/use-toast";

export function AppealForm({ strikeId, userId }: { strikeId: string; userId: string }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    const supabase = createClient();

    const { error } = await supabase.from("appeals").insert({
      strike_id: strikeId,
      user_id: userId,
      message,
    });

    setLoading(false);

    if (error) {
      toast({ title: "Error", variant: "destructive" });
      return;
    }

    toast({ title: "Appeal submitted for review" });
    setMessage("");
  }

  return (
    <div className="space-y-3">
      <Textarea
        placeholder="Explain why you believe this action was unfair..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <Button onClick={submit} disabled={loading || !message.trim()}>
        {loading ? "Submitting..." : "Submit Appeal"}
      </Button>
    </div>
  );
}
```

## Where to Apply (Next Steps)

Find these files and add moderation checks:

1. **Feed posts** — where `feed_posts` are inserted
   - File: wherever you handle `submitPost` or similar
   - Add: `moderateContent()` check

2. **Feed comments** — where `feed_comments` are inserted
   - File: wherever you handle `submitComment`
   - Add: `moderateContent()` check

3. **Events** — where `events` are created
   - File: wherever you handle `createEvent`
   - Add: `moderateContent()` check on title + description

4. **Event comments** — where `event_comments` are inserted
   - File: wherever you handle event comment submission
   - Add: `moderateContent()` check

5. **Lobbies** — where `live_lobbies` are created
   - File: wherever you handle `createLobby`
   - Add: `moderateContent()` check on title + description

6. **Lobby comments** — where `lobby_comments` are inserted
   - File: wherever you handle lobby comment submission
   - Add: `moderateContent()` check

## Admin Dashboard Access

The dashboard is already built and ready:
- Navigate to `/admin` (admin users only)
- Tab 1: Reports queue, manage with actions
- Tab 2: User search, view strikes, restrict/ban
- Tab 3: Review user appeals
- Tab 4: Manage banned phrases

## Error Handling

All moderation utilities are designed to fail gracefully:

```typescript
try {
  const moderation = await moderateContent(supabase, text);
  // moderation is always defined, never throws
} catch (err) {
  // This shouldn't happen, but log if it does
  console.error("Moderation error (unexpected):", err);
  // Allow content anyway (fail-open)
}
```

## Monitoring

Check `moderation_log` table for audit trail:
```sql
-- Recent moderation actions
select * from public.moderation_log
order by created_at desc
limit 50;

-- Actions against a specific user
select * from public.moderation_log
where target_user_id = 'user-id'
order by created_at desc;

-- All bans
select * from public.moderation_log
where action = 'ban_user'
order by created_at desc;
```

## Testing

1. **Test phrase filter** — add a banned phrase in admin, try posting it
2. **Test rate limit** — post 11 times rapidly (limit 10/hour)
3. **Test toxicity** — try highly toxic content (if API key set)
4. **Test restriction** — ban user, try posting (should fail)
5. **Test appeal** — user appeals, admin approves, check strikes

See `MODERATION.md` for more details.
