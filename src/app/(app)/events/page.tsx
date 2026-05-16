import Link from "next/link";
import { format, subDays } from "date-fns";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { visibleEventIds } from "@/lib/events-visible";
import { filterEventsByHorizon } from "@/lib/event-timing";
import { EventsExplorer, type EventRow } from "@/components/events/events-explorer";
import { Button } from "@/components/ui/button";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: { category?: string; when?: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const when = searchParams.when === "past" ? "past" : "upcoming";
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  const visibleIds = await visibleEventIds(supabase, user.id);
  if (!visibleIds.length) {
    return (
      <div className="space-y-6">
        <EventsHeader when={when} />
        <EventsExplorer initial={[]} initialCategory={searchParams.category} listHorizon={when} hostMap={{}} />
      </div>
    );
  }

  let q = supabase
    .from("events")
    .select(
      "id,title,description,category,event_date,start_time,end_time,timezone,location_name,host_user_id,host_display_name,organization_name,current_rsvp_count,max_capacity,cover_image_url,tags,visibility,interested_count"
    )
    .in("id", visibleIds)
    .eq("is_hidden", false)
    .neq("status", "cancelled");

  if (when === "upcoming") {
    q = q.gte("event_date", yesterday).order("event_date", { ascending: true }).order("start_time", { ascending: true }).limit(150);
  } else {
    q = q.lte("event_date", today).order("event_date", { ascending: false }).limit(200);
  }

  const { data: raw } = await q;
  const rows = filterEventsByHorizon((raw ?? []) as EventRow[], when);

  const hostIds = Array.from(new Set(rows.map((r) => r.host_user_id).filter(Boolean))) as string[];
  const { data: hostProfiles } = hostIds.length
    ? await supabase
        .from("profiles")
        .select("id, username, full_name, reputation_score, avatar_url, avatar_color")
        .in("id", hostIds)
    : { data: [] as { id: string; username: string; full_name?: string; reputation_score?: number; avatar_url?: string; avatar_color?: string }[] };
  const hostMap = Object.fromEntries((hostProfiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <EventsHeader when={when} />
      <EventsExplorer
        initial={rows}
        initialCategory={searchParams.category}
        hostMap={hostMap}
        listHorizon={when}
      />
    </div>
  );
}

function EventsHeader({ when }: { when: "upcoming" | "past" }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{APP_CONFIG.EVENTS_LABEL}</h1>
          <p className="text-muted-foreground">
            {when === "past"
              ? "Past happenings — open any event to see details and comments."
              : "Planned campus happenings — RSVP in one tap."}
          </p>
        </div>
        <Button className="brand shrink-0" asChild>
          <Link href="/events/new">New event</Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        <Button
          variant={when === "upcoming" ? "secondary" : "ghost"}
          size="sm"
          className={cn(when === "upcoming" && "ring-1 ring-[hsl(var(--accent))]/25")}
          asChild
        >
          <Link href="/events">Upcoming</Link>
        </Button>
        <Button
          variant={when === "past" ? "secondary" : "ghost"}
          size="sm"
          className={cn(when === "past" && "ring-1 ring-[hsl(var(--accent))]/25")}
          asChild
        >
          <Link href="/events?when=past">Past</Link>
        </Button>
      </div>
    </div>
  );
}
