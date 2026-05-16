"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ProfileLink } from "@/components/profile-link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

export type EventCommentRow = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  profiles: { username: string; full_name: string; reputation_score?: number | null } | null;
};

export function EventCommentsSection({
  eventId,
  userId,
  enabled,
  initial,
}: {
  eventId: string;
  userId: string;
  enabled: boolean;
  initial: EventCommentRow[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("event_comments").insert({
      event_id: eventId,
      user_id: userId,
      body: body.trim(),
    });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t post", description: error.message, variant: "destructive" });
      return;
    }
    setBody("");
    toast({ title: "Comment posted" });
    router.refresh();
  }

  if (!enabled) {
    return <p className="text-sm text-muted-foreground">Comments are turned off for this event.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Textarea
          placeholder="Say something nice…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
        />
        <Button size="sm" onClick={submit} disabled={loading}>
          Post comment
        </Button>
      </div>
      <ul className="space-y-3">
        {initial.map((c) => (
          <li key={c.id} className="rounded-lg border bg-card/50 p-3 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {c.profiles?.username ? (
                <ProfileLink
                  username={c.profiles.username}
                  displayName={c.profiles.full_name || c.profiles.username || "Student"}
                  reputationScore={c.profiles.reputation_score}
                />
              ) : (
                <span>{c.profiles?.full_name || c.profiles?.username || "Student"}</span>
              )}
              <span className="text-xs font-normal text-muted-foreground">
                {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
              </span>
            </p>
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.body}</p>
          </li>
        ))}
        {!initial.length ? <p className="text-sm text-muted-foreground">No comments yet.</p> : null}
      </ul>
    </div>
  );
}
