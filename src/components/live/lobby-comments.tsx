"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { ProfileLink } from "@/components/profile-link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

export type LobbyCommentRow = {
  id: string;
  body: string;
  created_at: string;
  profiles: { username: string; full_name: string; reputation_score?: number | null } | null;
};

export function LobbyComments({
  lobbyId,
  userId,
  initial,
}: {
  lobbyId: string;
  userId: string;
  initial: LobbyCommentRow[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("lobby_comments").insert({
      lobby_id: lobbyId,
      user_id: userId,
      body: body.trim(),
    });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t send", description: error.message, variant: "destructive" });
      return;
    }
    setBody("");
    toast({ title: "Posted" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Textarea
        rows={2}
        placeholder="Quick coordination…"
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <Button size="sm" onClick={submit} disabled={loading}>
        Send
      </Button>
      <ul className="space-y-2">
        {initial.map((c) => (
          <li key={c.id} className="rounded-md border bg-muted/30 p-2 text-sm">
            <span className="inline-flex flex-wrap items-center gap-2">
              {c.profiles?.username ? (
                <ProfileLink
                  username={c.profiles.username}
                  displayName={c.profiles.full_name || c.profiles.username || "Student"}
                  reputationScore={c.profiles.reputation_score}
                />
              ) : (
                <span className="font-medium">
                  {c.profiles?.full_name || c.profiles?.username || "Student"}
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
              </span>
            </span>
            <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
        {!initial.length ? <p className="text-sm text-muted-foreground">No messages yet.</p> : null}
      </ul>
    </div>
  );
}
