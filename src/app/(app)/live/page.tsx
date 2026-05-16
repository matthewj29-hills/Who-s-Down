import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { visibleLobbyIds } from "@/lib/lobbies-visible";
import { LiveExplorer, type LobbyRow } from "@/components/live/live-explorer";
import { Button } from "@/components/ui/button";

export default async function LiveListPage({
  searchParams,
}: {
  searchParams: { when?: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const when = searchParams.when === "past" ? "past" : "upcoming";
  const visibleIds = await visibleLobbyIds(supabase, user.id);
  const now = new Date().toISOString();

  let lobbyQuery = supabase
    .from("live_lobbies")
    .select(
      "id,title,category,location_name,starts_at,end_at,max_people,current_join_count,status,visibility,interested_count"
    )
    .in("id", visibleIds)
    .eq("is_hidden", false);

  if (when === "upcoming") {
    lobbyQuery = lobbyQuery
      .eq("is_active", true)
      .gt("end_at", now)
      .order("starts_at", { ascending: true })
      .limit(150);
  } else {
    lobbyQuery = lobbyQuery.order("end_at", { ascending: false }).lt("end_at", now).limit(150);
  }

  const { data } = visibleIds.length ? await lobbyQuery : { data: [] };

  const rows = (data ?? []) as LobbyRow[];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{APP_CONFIG.LIVE_LABEL}</h1>
            <p className="text-muted-foreground">
              {when === "past"
                ? "Ended lobbies — open one to read the thread and details."
                : "Fast meetups — who's around right now?"}
            </p>
          </div>
          <Button className="brand shrink-0" asChild>
            <Link href="/live/new">New lobby</Link>
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-border pb-2">
          <Button
            variant={when === "upcoming" ? "secondary" : "ghost"}
            size="sm"
            className={cn(when === "upcoming" && "ring-1 ring-[hsl(var(--accent))]/25")}
            asChild
          >
            <Link href="/live">Upcoming</Link>
          </Button>
          <Button
            variant={when === "past" ? "secondary" : "ghost"}
            size="sm"
            className={cn(when === "past" && "ring-1 ring-[hsl(var(--accent))]/25")}
            asChild
          >
            <Link href="/live?when=past">Past</Link>
          </Button>
        </div>
      </div>
      <LiveExplorer initial={rows} listHorizon={when} />
    </div>
  );
}
