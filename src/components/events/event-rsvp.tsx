"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Status = "going" | "waitlist" | "interested" | null;

type Props = {
  eventId: string;
  userId: string;
  allowWaitlist: boolean;
  initialStatus: Status;
  isFull: boolean;
};

function primaryRsvpAction(isFull: boolean, allowWaitlist: boolean): "going" | "waitlist" | null {
  if (!isFull) return "going";
  if (allowWaitlist) return "waitlist";
  return null;
}

export function EventRsvp({
  eventId,
  userId,
  allowWaitlist,
  initialStatus,
  isFull,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);

  async function setRsvp(nextStatus: "going" | "waitlist" | "interested") {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("event_rsvps")
      .upsert({ event_id: eventId, user_id: userId, status: nextStatus }, { onConflict: "event_id,user_id" });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn't update", description: error.message, variant: "destructive" });
      return;
    }
    setStatus(nextStatus);
    const msg =
      nextStatus === "going" ? "You're going!" : nextStatus === "interested" ? "Marked as interested" : "You're on the waitlist";
    toast({ title: msg });
    router.refresh();
  }

  async function unrsvp() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("event_rsvps").delete().eq("event_id", eventId).eq("user_id", userId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t update RSVP", description: error.message, variant: "destructive" });
      return;
    }
    setStatus(null);
    toast({ title: "RSVP removed" });
    router.refresh();
  }

  if (status === "going") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled className="brand">
          You’re going
        </Button>
        <Button variant="outline" size="sm" onClick={() => setRsvp("interested")} disabled={loading}>
          Switch to interested
        </Button>
        <Button variant="ghost" size="sm" onClick={unrsvp} disabled={loading}>
          Un-RSVP
        </Button>
      </div>
    );
  }
  if (status === "waitlist") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled variant="secondary">
          On waitlist
        </Button>
        <Button variant="outline" size="sm" onClick={() => setRsvp("interested")} disabled={loading}>
          Switch to interested
        </Button>
        <Button variant="ghost" size="sm" onClick={unrsvp} disabled={loading}>
          Leave waitlist
        </Button>
      </div>
    );
  }
  if (status === "interested") {
    const next = primaryRsvpAction(isFull, allowWaitlist);
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled variant="outline">
          Interested
        </Button>
        <Button
          className="brand"
          size="sm"
          onClick={() => next && setRsvp(next)}
          disabled={loading || !next}
        >
          {isFull && allowWaitlist ? "Join waitlist" : isFull ? "Event full" : "RSVP going"}
        </Button>
        <Button variant="ghost" size="sm" onClick={unrsvp} disabled={loading}>
          Remove
        </Button>
      </div>
    );
  }

  const primary = primaryRsvpAction(isFull, allowWaitlist);
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        className="brand"
        onClick={() => primary && setRsvp(primary)}
        disabled={loading || !primary}
      >
        {isFull && allowWaitlist ? "Join waitlist" : isFull ? "Full" : "RSVP"}
      </Button>
      <Button variant="outline" onClick={() => setRsvp("interested")} disabled={loading}>
        Interested
      </Button>
    </div>
  );
}
