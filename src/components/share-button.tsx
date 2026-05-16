"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export function ShareButton({ path }: { path: string }) {
  async function copy() {
    const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Couldn’t copy", variant: "destructive" });
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      <Copy className="h-4 w-4" />
      Copy link
    </Button>
  );
}
