"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this event permanently?")) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("events").delete().eq("id", eventId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t delete", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Event deleted" });
    router.push("/events");
    router.refresh();
  }

  return (
    <Button type="button" variant="destructive" size="sm" disabled={loading} onClick={onDelete}>
      Delete event
    </Button>
  );
}
