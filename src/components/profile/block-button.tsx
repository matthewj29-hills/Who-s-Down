/**
 * Block Button — User blocking UI component
 *
 * Usage:
 * <BlockButton blocker={currentUserId} blocked={profileUserId} />
 */

"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Ban } from "lucide-react";

interface BlockButtonProps {
  blocker: string;
  blocked: string;
}

export function BlockButton({ blocker, blocked }: BlockButtonProps) {
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    checkBlockStatus();
  }, [blocker, blocked]);

  async function checkBlockStatus() {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("user_blocks")
        .select("id")
        .eq("blocker_id", blocker)
        .eq("blocked_id", blocked)
        .single();

      setIsBlocked(Boolean(data));
    } catch {
      setIsBlocked(false);
    } finally {
      setLoading(false);
    }
  }

  async function toggleBlock() {
    setActionLoading(true);
    const supabase = createClient();

    try {
      if (isBlocked) {
        await supabase.from("user_blocks").delete().eq("blocker_id", blocker).eq("blocked_id", blocked);
        setIsBlocked(false);
        toast({ title: "User unblocked" });
      } else {
        await supabase.from("user_blocks").insert({
          blocker_id: blocker,
          blocked_id: blocked,
        });
        setIsBlocked(true);
        toast({ title: "User blocked" });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update block status",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <Button variant="outline" size="sm" disabled>
        Loading...
      </Button>
    );
  }

  return (
    <Button
      variant={isBlocked ? "destructive" : "outline"}
      size="sm"
      onClick={toggleBlock}
      disabled={actionLoading}
      className="gap-2"
    >
      <Ban className="h-4 w-4" />
      {isBlocked ? "Unblock" : "Block"}
    </Button>
  );
}
