"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type LobbyFriendOption = {
  id: string;
  username: string;
  full_name: string;
  alreadyInvited: boolean;
};

export function InviteFriendsToLobby({
  lobbyId,
  friends,
}: {
  lobbyId: string;
  friends: LobbyFriendOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  const inviteable = friends.filter((f) => !f.alreadyInvited);

  async function submit() {
    const ids = Object.entries(selected)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (!ids.length) {
      toast({ title: "Pick at least one friend" });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    let sent = 0;
    let firstError: string | null = null;
    for (const invitee_id of ids) {
      const { error } = await supabase.from("lobby_invites").insert({
        lobby_id: lobbyId,
        invitee_id,
      });
      if (error) {
        if (!firstError) firstError = error.message;
      } else {
        sent += 1;
      }
    }
    setLoading(false);
    if (sent > 0) {
      toast({
        title: `Invited ${sent} friend(s)`,
        ...(ids.length > sent && firstError
          ? { description: `Some failed: ${firstError}` }
          : {}),
      });
    } else {
      toast({
        title: "Couldn’t send invites",
        description: firstError ?? "Check you’re still signed in and try again.",
        variant: "destructive",
      });
    }
    setOpen(false);
    setSelected({});
    router.refresh();
  }

  if (!inviteable.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Add friends from the Friends tab to invite them to this lobby.
      </p>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          Invite friends
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Invite friends to lobby</DialogTitle>
          <DialogDescription>
            Mutual friends only. They&apos;ll see this under Friends → Lobby invites.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {inviteable.map((f) => (
            <div key={f.id} className="flex items-center gap-3">
              <Checkbox
                id={`lob-inv-${f.id}`}
                checked={Boolean(selected[f.id])}
                onCheckedChange={(c) => setSelected((s) => ({ ...s, [f.id]: Boolean(c) }))}
              />
              <Label htmlFor={`lob-inv-${f.id}`} className="font-normal">
                {f.full_name || f.username}{" "}
                <span className="text-muted-foreground">@{f.username}</span>
              </Label>
            </div>
          ))}
        </div>
        <Button className="w-full brand" disabled={loading} onClick={submit}>
          {loading ? "Sending…" : "Send invites"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
