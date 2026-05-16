"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function FriendRequestRow({
  mode,
  requestId,
  targetUserId,
  username,
  fullName,
}: {
  mode: "incoming" | "outgoing";
  requestId: string;
  targetUserId?: string;
  username: string;
  fullName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function accept() {
    setLoading(true);
    const { error } = await createClient().rpc("accept_friend_request", { p_request_id: requestId });
    setLoading(false);
    if (error) toast({ title: "Couldn’t accept", description: error.message, variant: "destructive" });
    else {
      toast({ title: "You’re now friends" });
      router.refresh();
    }
  }

  async function decline() {
    setLoading(true);
    const { error } = await createClient()
      .from("friend_requests")
      .update({ status: "declined" })
      .eq("id", requestId);
    setLoading(false);
    if (error) toast({ title: "Couldn’t decline", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Declined" });
      router.refresh();
    }
  }

  async function cancel() {
    if (!targetUserId) return;
    setLoading(true);
    const { error } = await createClient().from("friend_requests").delete().eq("id", requestId);
    setLoading(false);
    if (error) toast({ title: "Couldn’t cancel", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Cancelled" });
      router.refresh();
    }
  }

  return (
    <Card className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Link href={`/profile/${encodeURIComponent(username)}`} className="font-medium hover:underline">
          {fullName || username}
        </Link>
        <p className="text-sm text-muted-foreground">@{username}</p>
      </div>
      {mode === "incoming" ? (
        <div className="flex gap-2">
          <Button size="sm" className="brand" disabled={loading} onClick={accept}>
            Accept
          </Button>
          <Button size="sm" variant="outline" disabled={loading} onClick={decline}>
            Decline
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={loading} onClick={cancel}>
          Cancel
        </Button>
      )}
    </Card>
  );
}
