import Link from "next/link";
import { redirect } from "next/navigation";
import { parseISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileAvatar } from "@/components/profile-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ReputationBadge } from "@/components/reputation-badge";
import { APP_CONFIG } from "@/lib/config";
import { formatEventDateTime } from "@/lib/dates";
import { isEventPast, isEventUpcoming } from "@/lib/event-timing";

type EventMini = {
  id: string;
  title: string;
  event_date: string;
  start_time: string;
  end_time?: string | null;
  timezone?: string | null;
  status?: string;
};

type LobbyMini = {
  id: string;
  title: string;
  starts_at: string;
  end_at: string;
  category: string;
  status?: string;
};

function partitionLobbiesByEnd(lobbies: LobbyMini[]) {
  const now = Date.now();
  const upcoming = lobbies.filter((l) => parseISO(l.end_at).getTime() >= now);
  const past = lobbies.filter((l) => parseISO(l.end_at).getTime() < now);
  return { upcoming, past };
}

function EventList({
  items,
  empty,
}: {
  items: EventMini[];
  empty: string;
}) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((e) => {
        const dt = formatEventDateTime(e.event_date, e.start_time, e.end_time ?? null, e.timezone ?? "");
        return (
          <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
            <Link href={`/events/${e.id}`} className="font-medium text-[hsl(var(--accent))] hover:underline">
              {e.title}
            </Link>
            <span className="text-xs text-muted-foreground">
              {dt.short}
              {e.status ? ` · ${e.status}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function LobbyList({ items, empty }: { items: LobbyMini[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((l) => {
        const ended = parseISO(l.end_at).getTime() < Date.now();
        return (
          <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
            <Link href={`/live/${l.id}`} className="font-medium text-[hsl(var(--accent))] hover:underline">
              {l.title}
            </Link>
            <span className="text-xs text-muted-foreground">
              {l.category}
              {ended ? " · Ended" : " · Live / upcoming"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  await supabase.rpc("recompute_reputation", { p_user: user.id });

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) redirect("/auth/login");

  const { data: myPosts } = await supabase
    .from("feed_posts")
    .select("id,title,body_text,score,created_at")
    .eq("author_user_id", user.id)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .limit(12);

  const { data: myEventsRaw } = await supabase
    .from("events")
    .select("id,title,event_date,start_time,end_time,timezone,status")
    .eq("host_user_id", user.id)
    .order("event_date", { ascending: false })
    .limit(40);

  const hosted = (myEventsRaw ?? []) as EventMini[];
  const hostedUpcoming = hosted.filter((e) => isEventUpcoming(e));
  const hostedPast = hosted.filter((e) => isEventPast(e));

  const { data: rsvpsRaw } = await supabase
    .from("event_rsvps")
    .select("event_id, status, events(id,title,event_date,start_time,end_time,timezone)")
    .eq("user_id", user.id)
    .limit(40);

  const rsvpEvents: (EventMini & { rsvpStatus: string })[] = [];
  for (const r of rsvpsRaw ?? []) {
    const ev = r.events;
    const e = Array.isArray(ev) ? ev[0] : ev;
    if (e && typeof e === "object" && "id" in e) {
      const row = e as EventMini;
      rsvpEvents.push({ ...row, rsvpStatus: r.status });
    }
  }
  const rsvpUpcoming = rsvpEvents.filter((e) => isEventUpcoming(e));
  const rsvpPast = rsvpEvents.filter((e) => isEventPast(e));

  const { data: joinedRaw } = await supabase
    .from("lobby_participants")
    .select("created_at, live_lobbies(id,title,starts_at,end_at,category,status)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);

  const joinedLobbies: LobbyMini[] = [];
  for (const row of joinedRaw ?? []) {
    const L = row.live_lobbies;
    const lobby = Array.isArray(L) ? L[0] : L;
    if (lobby && typeof lobby === "object" && "id" in lobby) {
      joinedLobbies.push(lobby as LobbyMini);
    }
  }
  const { upcoming: lobbiesUpcoming, past: lobbiesPast } = partitionLobbiesByEnd(joinedLobbies);

  const { count: friendCount } = await supabase
    .from("friendships")
    .select("*", { count: "exact", head: true })
    .or(`user_low.eq.${user.id},user_high.eq.${user.id}`);

  return (
    <div className="space-y-8 pb-12">
      <div className="overflow-hidden rounded-2xl border border-[hsl(var(--accent))]/10 bg-gradient-to-br from-card via-card to-[hsl(var(--accent))]/5 p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <ProfileAvatar
              avatarUrl={profile.avatar_url}
              avatarColor={(profile as { avatar_color?: string | null }).avatar_color}
              fullName={profile.full_name}
              username={profile.username}
              className="h-24 w-24 border-4 border-background shadow-lg"
            />
            <div>
              <h1 className="text-2xl font-bold">{profile.full_name}</h1>
              <p className="text-muted-foreground">@{profile.username}</p>
              {profile.email ? <p className="text-sm text-muted-foreground">{profile.email}</p> : null}
              {typeof (profile as { reputation_score?: number }).reputation_score === "number" ? (
                <div className="mt-3">
                  <ReputationBadge
                    score={(profile as { reputation_score: number }).reputation_score}
                    showTooltip
                  />
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    Earned from hosting past events, going to past events, successful live lobbies, and posts
                    (capped). Comments don&apos;t add points.
                  </p>
                </div>
              ) : null}
              {profile.bio ? <p className="mt-2 max-w-prose text-sm">{profile.bio}</p> : null}
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {profile.year_in_school ? <span>{profile.year_in_school}</span> : null}
                {profile.organization_name ? <span>· {profile.organization_name}</span> : null}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button asChild variant="outline">
              <Link href="/friends">
                Friends{typeof friendCount === "number" ? ` (${friendCount})` : ""}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profile/edit">Edit profile</Link>
            </Button>
            <SignOutButton />
          </div>
        </div>
      </div>

      <Separator />

      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="feed">{APP_CONFIG.FEED_LABEL}</TabsTrigger>
          <TabsTrigger value="events">{APP_CONFIG.EVENTS_LABEL}</TabsTrigger>
          <TabsTrigger value="live">{APP_CONFIG.LIVE_LABEL}</TabsTrigger>
        </TabsList>

        <TabsContent value="feed" className="mt-6 space-y-3">
          <p className="text-sm text-muted-foreground">
            Posts you&apos;ve shared — open any thread to keep the conversation going.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {myPosts?.length ? (
              myPosts.map((p) => (
                <Link key={p.id} href={`/feed/${p.id}`}>
                  <Card className="transition-all hover:border-[hsl(var(--accent))]/20 hover:shadow-md">
                    <CardHeader className="py-3">
                      <CardTitle className="line-clamp-2 text-sm font-medium">
                        {p.title || p.body_text.slice(0, 80)}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">Score {p.score}</p>
                    </CardHeader>
                  </Card>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No posts yet.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="events" className="mt-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            Hosting and RSVPs — past events stay here so you can open details and comments anytime.
          </p>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">You&apos;re hosting</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Upcoming</p>
                  <EventList items={hostedUpcoming} empty="No upcoming hosted events." />
                </div>
                <Separator />
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Past</p>
                  <EventList items={hostedPast} empty="No past hosted events yet." />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">RSVPs &amp; interested</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Upcoming</p>
                  {!rsvpUpcoming.length ? (
                    <p className="text-sm text-muted-foreground">No upcoming RSVPs.</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {rsvpUpcoming.map((e) => {
                        const dt = formatEventDateTime(
                          e.event_date,
                          e.start_time,
                          e.end_time ?? null,
                          e.timezone ?? ""
                        );
                        return (
                          <li
                            key={e.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0"
                          >
                            <Link
                              href={`/events/${e.id}`}
                              className="font-medium text-[hsl(var(--accent))] hover:underline"
                            >
                              {e.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary" className="text-[10px]">
                                {e.rsvpStatus}
                              </Badge>
                              <span className="text-xs text-muted-foreground">{dt.short}</span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <Separator />
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Past</p>
                  {!rsvpPast.length ? (
                    <p className="text-sm text-muted-foreground">No past RSVPs yet.</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {rsvpPast.map((e) => {
                        const dt = formatEventDateTime(
                          e.event_date,
                          e.start_time,
                          e.end_time ?? null,
                          e.timezone ?? ""
                        );
                        return (
                          <li
                            key={e.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0"
                          >
                            <Link
                              href={`/events/${e.id}`}
                              className="font-medium text-[hsl(var(--accent))] hover:underline"
                            >
                              {e.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="outline" className="text-[10px]">
                                {e.rsvpStatus}
                              </Badge>
                              <span className="text-xs text-muted-foreground">{dt.short}</span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="live" className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Lobbies you joined — ended ones stay available for chat history and details.
          </p>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Your lobbies</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Active / upcoming
                </p>
                <LobbyList items={lobbiesUpcoming} empty="None right now — join one from the Live tab." />
              </div>
              <Separator />
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Past</p>
                <LobbyList items={lobbiesPast} empty="No past lobbies yet." />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
