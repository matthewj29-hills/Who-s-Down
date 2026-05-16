"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this post?")) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("feed_posts").update({ is_deleted: true }).eq("id", postId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t delete", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Post removed" });
    router.push("/feed");
    router.refresh();
  }

  return (
    <Button type="button" variant="destructive" size="sm" disabled={loading} onClick={onDelete}>
      Delete post
    </Button>
  );
}
