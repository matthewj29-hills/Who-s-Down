"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export function VoteButtons({
  postId,
  userId,
  score,
  up,
  down,
  initialVote,
}: {
  postId: string;
  userId: string;
  score: number;
  up: number;
  down: number;
  initialVote: "up" | "down" | null;
}) {
  const router = useRouter();
  const [vote, setCurrentVote] = useState(initialVote);
  const [counts, setCounts] = useState({ score, up, down });
  const [loading, setLoading] = useState(false);

  async function applyVote(next: "up" | "down" | null) {
    setLoading(true);
    const supabase = createClient();
    if (next === null) {
      const { error } = await supabase.from("feed_votes").delete().eq("post_id", postId).eq("user_id", userId);
      if (error) {
        toast({ title: "Couldn’t update vote", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }
    } else {
      const { error } = await supabase.from("feed_votes").upsert(
        { post_id: postId, user_id: userId, vote: next },
        { onConflict: "post_id,user_id" }
      );
      if (error) {
        toast({ title: "Couldn’t update vote", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }
    }
    const { data: row } = await supabase
      .from("feed_posts")
      .select("upvote_count,downvote_count,score")
      .eq("id", postId)
      .single();
    setLoading(false);
    if (row) setCounts({ score: row.score, up: row.upvote_count, down: row.downvote_count });
    setCurrentVote(next);
    router.refresh();
  }

  async function onUp() {
    try {
      if (vote === "up") await applyVote(null);
      else await applyVote("up");
    } catch {
      toast({ title: "Vote failed", variant: "destructive" });
    }
  }

  async function onDown() {
    try {
      if (vote === "down") await applyVote(null);
      else await applyVote("down");
    } catch {
      toast({ title: "Vote failed", variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={vote === "up" ? "default" : "outline"}
        className="gap-1"
        disabled={loading}
        onClick={onUp}
      >
        <ThumbsUp className="h-4 w-4" />
        {counts.up}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={vote === "down" ? "destructive" : "outline"}
        className="gap-1"
        disabled={loading}
        onClick={onDown}
      >
        <ThumbsDown className="h-4 w-4" />
        {counts.down}
      </Button>
      <span className="text-sm text-muted-foreground">Score {counts.score}</span>
    </div>
  );
}
