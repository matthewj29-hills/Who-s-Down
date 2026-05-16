import Link from "next/link";
import Image from "next/image";
import { format, subDays } from "date-fns";
import { ArrowRight, CalendarDays, Lock, MessageSquare, Sparkles, Zap } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { formatEventDateTime, lobbyUrgencyLabel } from "@/lib/dates";
import { filterEventsByHorizon } from "@/lib/event-timing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileLink } from "@/components/profile-link";
import { ProfileAvatar } from "@/components/profile-avatar";
import { profileInfoMap } from "@/lib/reputation-batch";
import { visibleLobbyIds } from "@/lib/lobbies-visible";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const now = new Date().toISOString();
  const { visibleEventIds } = await import("@/lib/events-visible");
  const visibleEventIdsList = user ? await visibleEventIds(supabase, user.id) : [];
  const visibleLobbyIdsList = user ? await visibleLobbyIds(supabase, user.id) : [];

  const yesterdayStr = format(subDays(new Date(), 1), "yyyy-MM-dd");

  const [{ data: eventsRaw }, { data: lobbies }, { data: posts }] = await Promise.all([
    visibleEventIdsList.length
      ? supabase
          .from("events")
          .select(
            "id,title,category,event_date,start_time,end_time,timezone,location_name,current_rsvp_count,max_capacity,cover_image_url,host_display_name,visibility,interested_count"
          )
          .in("id", visibleEventIdsList)
          .eq("is_hidden", false)
          .neq("status", "cancelled")
          .gte("event_date", yesterdayStr)
          .order("event_date", { ascending: true })
          .order("start_time", { ascending: true })
          .limit(24)
      : { data: [] },
    visibleLobbyIdsList.length
      ? supabase
          .from("live_lobbies")
          .select("id,title,category,location_name,starts_at,end_at,max_people,current_join_count,status,visibility,interested_count")
          .in("id", visibleLobbyIdsList)
          .eq("is_hidden", false)
          .eq("is_active", true)
          .gt("end_at", now)
          .order("starts_at", { ascending: true })
          .limit(4)
      : { data: [] },
    supabase
      .from("feed_posts")
      .select(
        "id,title,body_text,score,category,created_at,author_display_name,author_user_id,media_urls"
      )
      .eq("is_deleted", false)
      .eq("is_hidden", false)
      .order("score", { ascending: false })
      .limit(4),
  ]);

  const authorIds = (posts ?? []).map((p) => p.author_user_id).filter(Boolean) as string[];
  const profileByUser = await profileInfoMap(supabase, authorIds);

  const events = filterEventsByHorizon(eventsRaw ?? [], "upcoming").slice(0, 4);

  return (
    <div className="space-y-10">
      <div className="relative overflow-hidden rounded-2xl border border-[hsl(var(--accent))]/15 bg-gradient-to-br from-card via-card to-[hsl(var(--accent))]/5 p-5 shadow-sm md:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-[hsl(var(--accent))]/10 blur-3xl" />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-[hsl(var(--accent))]">
            <Sparkles className="h-4 w-4" /> {APP_CONFIG.PRODUCT_SUBTITLE}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Campus pulse</h1>
          <p className="text-muted-foreground">Events, live lobbies, and what everyone&apos;s saying.</p>
        </div>
        <Button className="brand shrink-0" asChild>
          <Link href="/create">
            Create something <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        </div>
      </div>

      <section className="rounded-xl border border-[hsl(var(--accent))]/10 bg-card/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]">
              <CalendarDays className="h-4 w-4" />
            </span>
            {APP_CONFIG.EVENTS_LABEL}
          </h2>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events">Upcoming</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events?when=past">Past</Link>
            </Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {events?.length ? (
            events.map((e) => {
              const ev = e as {
                event_date: string;
                start_time: string;
                end_time?: string | null;
                timezone?: string | null;
                visibility?: string;
              };
              const dt = formatEventDateTime(ev.event_date, ev.start_time, ev.end_time ?? null, ev.timezone ?? "");
              const isPrivate = ev.visibility === "private";
              return (
                <Link key={e.id} href={`/events/${e.id}`}>
                  <Card className="group h-full overflow-hidden border-border/80 transition-all hover:border-[hsl(var(--accent))]/25 hover:shadow-lg">
                    {e.cover_image_url ? (
                      <div className="relative aspect-[2/1] w-full overflow-hidden bg-muted">
                        <Image
                          src={e.cover_image_url}
                          alt=""
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 50vw"
                        />
                        {isPrivate && (
                          <Badge variant="secondary" className="absolute right-2 top-2 gap-1 shadow-sm">
                            <Lock className="h-3 w-3" />
                            Private
                          </Badge>
                        )}
                      </div>
                    ) : null}
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">{e.category}</Badge>
                          {isPrivate && !e.cover_image_url && (
                            <Badge variant="outline" className="gap-1">
                              <Lock className="h-3 w-3" />
                              Private
                            </Badge>
                          )}
                        </div>
                        <span className="text-right text-xs text-muted-foreground">
                          <span className="block">
                            {e.current_rsvp_count}/{e.max_capacity} going
                          </span>
                          {typeof (e as { interested_count?: number }).interested_count === "number" &&
                          (e as { interested_count: number }).interested_count > 0 ? (
                            <span className="block text-[hsl(var(--accent))]">
                              {(e as { interested_count: number }).interested_count} interested
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <CardTitle className="line-clamp-2 text-base">{e.title}</CardTitle>
                      <CardDescription className="line-clamp-2">
                        {dt.short} · {e.location_name}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              );
            })
          ) : (
            <Card className="border-dashed sm:col-span-2">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No upcoming events yet.{" "}
                <Link href="/events/new" className="font-medium text-[hsl(var(--accent))] underline">
                  Host the first one
                </Link>
                .
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[hsl(var(--accent))]/10 bg-card/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--accent-warm))]/15 text-[hsl(var(--accent-warm))]">
              <Zap className="h-4 w-4" />
            </span>
            {APP_CONFIG.LIVE_LABEL}
          </h2>
          <div className="flex flex-wrap gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/live">Upcoming</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/live?when=past">Past</Link>
            </Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {lobbies?.length ? (
            lobbies.map((l) => {
              const u = lobbyUrgencyLabel(l.starts_at, l.end_at);
              const lobPrivate = (l as { visibility?: string }).visibility === "private";
              const intCount = (l as { interested_count?: number }).interested_count ?? 0;
              return (
                <Link key={l.id} href={`/live/${l.id}`}>
                  <Card className="h-full border-[hsl(var(--accent))]/25 bg-gradient-to-br from-card to-[hsl(var(--accent))]/5 transition-all hover:shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={u.variant}>{u.label}</Badge>
                        <Badge variant="outline">{l.category}</Badge>
                        {lobPrivate ? (
                          <Badge variant="secondary" className="gap-1">
                            <Lock className="h-3 w-3" />
                            Private
                          </Badge>
                        ) : null}
                      </div>
                      <CardTitle className="line-clamp-2 text-base">{l.title}</CardTitle>
                      <CardDescription>
                        {l.current_join_count}/{l.max_people} going
                        {intCount > 0 ? ` · ${intCount} interested` : ""} · {l.location_name || "Campus"}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              );
            })
          ) : (
            <Card className="border-dashed sm:col-span-2">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No active lobbies.{" "}
                <Link href="/live/new" className="font-medium text-[hsl(var(--accent))] underline">
                  Start one in seconds
                </Link>
                .
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[hsl(var(--accent))]/10 bg-card/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]">
              <MessageSquare className="h-4 w-4" />
            </span>
            Trending · {APP_CONFIG.FEED_LABEL}
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/feed">See all</Link>
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {posts?.length ? (
            posts.map((p) => {
              const info = p.author_user_id ? profileByUser[p.author_user_id] : undefined;
              return (
                <Card
                  key={p.id}
                  className="group h-full border-border/80 transition-all hover:border-[hsl(var(--accent))]/25 hover:shadow-lg"
                >
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {info ? (
                          <>
                            <ProfileAvatar
                              avatarUrl={info.avatar_url}
                              avatarColor={info.avatar_color}
                              fullName={info.full_name ?? p.author_display_name}
                              username={info.username}
                              className="h-8 w-8 shrink-0"
                            />
                            <ProfileLink
                              username={info.username}
                              displayName={p.author_display_name}
                              reputationScore={info.reputation_score}
                              className="text-xs"
                              badgeClassName="font-normal"
                            />
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground">{p.author_display_name}</span>
                        )}
                      </div>
                      <Badge variant="secondary">{p.category}</Badge>
                    </div>
                    <Link href={`/feed/${p.id}`} className="block">
                      {p.title ? (
                        <CardTitle className="line-clamp-2 text-base hover:underline">{p.title}</CardTitle>
                      ) : null}
                      <CardDescription className="line-clamp-3 whitespace-pre-wrap">
                        {p.body_text}
                      </CardDescription>
                    </Link>
                    <p className="text-xs text-muted-foreground">Score {p.score}</p>
                  </CardHeader>
                </Card>
              );
            })
          ) : (
            <Card className="border-dashed sm:col-span-2">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                The feed is quiet.{" "}
                <Link href="/feed/new" className="font-medium text-[hsl(var(--accent))] underline">
                  Drop the first post
                </Link>
                .
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[hsl(var(--accent))]/10 bg-card/60 p-4">
        <h2 className="mb-3 text-lg font-semibold">Browse by vibe</h2>
        <div className="flex flex-wrap gap-2">
          {[...APP_CONFIG.DEFAULT_EVENT_CATEGORIES].slice(0, 6).map((c) => (
            <Button key={c} variant="outline" size="sm" asChild>
              <Link href={`/events?category=${encodeURIComponent(c)}`}>{c}</Link>
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
