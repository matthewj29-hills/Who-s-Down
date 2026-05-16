"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { ProfileLink } from "@/components/profile-link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { ReportDialog } from "@/components/report-dialog";

export type FeedCommentRow = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  profiles: { username: string; full_name: string; reputation_score?: number | null } | null;
};

export function FeedComments({
  postId,
  userId,
  initial,
}: {
  postId: string;
  userId: string;
  initial: FeedCommentRow[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("feed_comments").insert({
      post_id: postId,
      user_id: userId,
      body: body.trim(),
    });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t comment", description: error.message, variant: "destructive" });
      return;
    }
    setBody("");
    toast({ title: "Comment added" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Textarea rows={3} placeholder="Join the conversation…" value={body} onChange={(e) => setBody(e.target.value)} />
      <Button size="sm" onClick={submit} disabled={loading}>
        Comment
      </Button>
      <ul className="space-y-3">
        {initial.map((c) => (
          <li key={c.id} className="rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                <span className="text-xs font-normal text-muted-foreground">
                  {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                </span>
              </span>
              <ReportDialog targetType="feed_comment" targetId={c.id} reporterId={userId} />
            </div>
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
