"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export function LobbyJoin({
  lobbyId,
  userId,
  isHost,
  joined,
  interested: initialInterested,
  isFull,
  ended,
}: {
  lobbyId: string;
  userId: string;
  isHost: boolean;
  joined: boolean;
  interested?: boolean;
  isFull: boolean;
  ended: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [interested, setInterested] = useState(Boolean(initialInterested));

  async function join() {
    if (isFull || ended) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("lobby_participants").insert({
      lobby_id: lobbyId,
      user_id: userId,
    });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn't join", description: error.message, variant: "destructive" });
      return;
    }
    setInterested(false);
    toast({ title: "You're in" });
    router.refresh();
  }

  async function markInterested() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("lobby_interested").insert({ lobby_id: lobbyId, user_id: userId });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn't update", description: error.message, variant: "destructive" });
      return;
    }
    setInterested(true);
    toast({ title: "Marked as interested" });
    router.refresh();
  }

  async function unmarkInterested() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("lobby_interested")
      .delete()
      .eq("lobby_id", lobbyId)
      .eq("user_id", userId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn't update", description: error.message, variant: "destructive" });
      return;
    }
    setInterested(false);
    toast({ title: "Removed" });
    router.refresh();
  }

  async function leave() {
    if (isHost) {
      toast({ title: "Host can't leave — cancel the lobby instead." });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("lobby_participants").delete().eq("lobby_id", lobbyId).eq("user_id", userId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn't leave", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Left lobby" });
    router.refresh();
  }

  if (ended) {
    return <Button disabled variant="secondary">Ended</Button>;
  }
  if (joined) {
    return (
      <Button variant="outline" onClick={leave} disabled={loading || isHost}>
        {isHost ? "You're hosting" : "Leave lobby"}
      </Button>
    );
  }
  if (interested) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled variant="outline">
          Interested
        </Button>
        <Button className="brand" size="sm" onClick={join} disabled={loading || isFull}>
          {isFull ? "Full" : "Join"}
        </Button>
        <Button variant="ghost" size="sm" onClick={unmarkInterested} disabled={loading}>
          Remove
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button className="brand" onClick={join} disabled={loading || isFull}>
        {isFull ? "Full" : "Join"}
      </Button>
      <Button variant="outline" onClick={markInterested} disabled={loading}>
        Interested
      </Button>
    </div>
  );
}
