"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import type { FriendRelationship } from "@/lib/friends";

export function FriendActionButton({
  targetUserId,
  myId,
  incomingRequestId,
  relationship,
}: {
  targetUserId: string;
  myId: string;
  incomingRequestId: string | null;
  relationship: FriendRelationship;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (relationship === "self") return null;

  async function sendRequest() {
    setLoading(true);
    const supabase = createClient();

    const { data: reverse } = await supabase
      .from("friend_requests")
      .select("id")
      .eq("from_user_id", targetUserId)
      .eq("to_user_id", myId)
      .eq("status", "pending")
      .maybeSingle();

    if (reverse?.id) {
      const { error } = await supabase.rpc("accept_friend_request", { p_request_id: reverse.id });
      setLoading(false);
      if (error) {
        toast({ title: "Couldn’t accept", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "You’re now friends" });
      router.refresh();
      return;
    }

    const { data: existing } = await supabase
      .from("friend_requests")
      .select("status")
      .eq("from_user_id", myId)
      .eq("to_user_id", targetUserId)
      .maybeSingle();

    if (existing?.status === "pending") {
      setLoading(false);
      toast({ title: "Request already sent" });
      return;
    }

    await supabase.from("friend_requests").delete().eq("from_user_id", myId).eq("to_user_id", targetUserId);

    const { error } = await supabase.from("friend_requests").insert({
      from_user_id: myId,
      to_user_id: targetUserId,
      status: "pending",
    });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t send request", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Friend request sent" });
    router.refresh();
  }

  async function accept() {
    if (!incomingRequestId) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("accept_friend_request", { p_request_id: incomingRequestId });
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t accept", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "You’re now friends" });
    router.refresh();
  }

  async function decline() {
    if (!incomingRequestId) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("friend_requests")
      .update({ status: "declined" })
      .eq("id", incomingRequestId)
      .eq("to_user_id", myId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t decline", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Request declined" });
    router.refresh();
  }

  async function cancelOutgoing() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("friend_requests")
      .delete()
      .eq("from_user_id", myId)
      .eq("to_user_id", targetUserId)
      .eq("status", "pending");
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t cancel", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Request cancelled" });
    router.refresh();
  }

  async function unfriend() {
    if (!confirm("Remove this friend?")) return;
    setLoading(true);
    const supabase = createClient();
    const { user_low, user_high } =
      myId < targetUserId
        ? { user_low: myId, user_high: targetUserId }
        : { user_low: targetUserId, user_high: myId };
    const { error } = await supabase.from("friendships").delete().eq("user_low", user_low).eq("user_high", user_high);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t remove friend", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Removed from friends" });
    router.refresh();
  }

  if (relationship === "friends") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled>
          Friends
        </Button>
        <Button variant="outline" size="sm" disabled={loading} onClick={unfriend}>
          Remove
        </Button>
      </div>
    );
  }

  if (relationship === "pending_out") {
    return (
      <Button variant="outline" disabled={loading} onClick={cancelOutgoing}>
        Cancel request
      </Button>
    );
  }

  if (relationship === "pending_in") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button className="brand" disabled={loading} onClick={accept}>
          Accept
        </Button>
        <Button variant="outline" disabled={loading} onClick={decline}>
          Decline
        </Button>
      </div>
    );
  }

  if (relationship === "declined") {
    return (
      <Button className="brand" disabled={loading} onClick={sendRequest}>
        Add friend
      </Button>
    );
  }

  return (
    <Button className="brand" disabled={loading} onClick={sendRequest}>
      Add friend
    </Button>
  );
}
