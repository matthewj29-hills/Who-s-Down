import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatEventDateTime } from "@/lib/dates";
import { EventRsvp } from "@/components/events/event-rsvp";
import { EventCommentsSection, type EventCommentRow } from "@/components/events/event-comments";
import { ShareButton } from "@/components/share-button";
import { ReportDialog } from "@/components/report-dialog";
import { DeleteEventButton } from "@/components/events/delete-event-button";
import { InviteFriendsToEvent, type FriendOption } from "@/components/friends/invite-friends-to-event";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MapLinks } from "@/components/map-links";
import { ProfileLink } from "@/components/profile-link";

export default async function EventDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: event } = await supabase.from("events").select("*").eq("id", params.id).single();
  if (!event) notFound();

  if ((event as { visibility?: string }).visibility === "private") {
    const isHost = event.host_user_id === user.id;
    const { data: invited } = await supabase
      .from("event_invites")
      .select("id")
      .eq("event_id", params.id)
      .eq("invitee_id", user.id)
      .maybeSingle();
    if (!isHost && !invited) notFound();
  }

  const { data: hostProfile } = await supabase
    .from("profiles")
    .select("username, reputation_score")
    .eq("id", event.host_user_id)
    .maybeSingle();

  const { data: myRsvp } = await supabase
    .from("event_rsvps")
    .select("status")
    .eq("event_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: commentsRaw } = await supabase
    .from("event_comments")
    .select("id, body, created_at, user_id, profiles(username, full_name, reputation_score)")
    .eq("event_id", params.id)
    .order("created_at", { ascending: false });

  const comments = (commentsRaw ?? []) as unknown as EventCommentRow[];

  const { data: friendshipRows } = await supabase
    .from("friendships")
    .select("user_low, user_high")
    .or(`user_low.eq.${user.id},user_high.eq.${user.id}`);

  const friendIds =
    friendshipRows?.map((row) => (row.user_low === user.id ? row.user_high : row.user_low)) ?? [];

  const { data: friendProfiles } = friendIds.length
    ? await supabase.from("profiles").select("id, username, full_name").in("id", friendIds).order("full_name")
    : { data: [] as { id: string; username: string; full_name: string }[] };

  const { data: existingInvites } = await supabase
    .from("event_invites")
    .select("invitee_id")
    .eq("event_id", params.id);

  const invitedSet = new Set((existingInvites ?? []).map((r) => r.invitee_id));
  const iAmInvited = invitedSet.has(user.id);

  const friendOptions: FriendOption[] =
    friendProfiles?.map((p) => ({
      id: p.id,
      username: p.username,
      full_name: p.full_name,
      alreadyInvited: invitedSet.has(p.id),
    })) ?? [];

  const isHost = event.host_user_id === user.id;
  const canInvite =
    isHost ||
    ((event as { visibility?: string; invite_permission?: string }).visibility === "private" &&
      (event as { invite_permission?: string }).invite_permission === "any_invitee" &&
      iAmInvited);

  const { data: related } = await supabase
    .from("events")
    .select("id,title,event_date,start_time,category")
    .eq("category", event.category)
    .neq("id", params.id)
    .eq("is_hidden", false)
    .limit(3);

  const startT = String(event.start_time).slice(0, 5);
  const endT = event.end_time ? String(event.end_time).slice(0, 5) : null;
  const dt = formatEventDateTime(event.event_date, startT, endT, event.timezone);

  const goingFull = event.current_rsvp_count >= event.max_capacity;
  const statusBadge =
    event.status === "cancelled"
      ? "destructive"
      : event.status === "full"
        ? "warning"
        : "secondary";

  return (
    <article className="space-y-8 pb-12">
      {event.cover_image_url ? (
        <div className="relative aspect-[21/9] w-full overflow-hidden rounded-xl bg-muted">
          <Image
            src={event.cover_image_url}
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{event.category}</Badge>
            <Badge variant={statusBadge}>{event.status}</Badge>
            {(event as { visibility?: string }).visibility === "private" ? (
              <Badge variant="outline" className="gap-1">
                <Lock className="h-3 w-3" />
                Private
              </Badge>
            ) : (
              <Badge variant="outline">{(event as { visibility?: string }).visibility || "public"}</Badge>
            )}
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{event.title}</h1>
          <p className="text-muted-foreground">
            {dt.short} · {dt.range}
          </p>
          <p className="text-sm">
            <span className="font-medium">{event.location_name}</span>
            {event.location_details ? (
              <span className="text-muted-foreground"> — {event.location_details}</span>
            ) : null}
          </p>
          {(event as { map_address?: string | null }).map_address ? (
            <MapLinks address={(event as { map_address: string }).map_address} className="mt-2" />
          ) : null}
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Hosted by{" "}
            {hostProfile?.username ? (
              <ProfileLink
                username={hostProfile.username}
                displayName={event.host_display_name}
                reputationScore={hostProfile.reputation_score}
              />
            ) : (
              <span className="font-medium text-foreground">{event.host_display_name}</span>
            )}
            {event.organization_name ? ` · ${event.organization_name}` : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ShareButton path={`/events/${event.id}`} />
          <ReportDialog targetType="event" targetId={event.id} reporterId={user.id} />
          {isHost ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/events/${event.id}/edit`}>Edit</Link>
              </Button>
              <DeleteEventButton eventId={event.id} />
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">Going</p>
          <p className="text-2xl font-semibold">
            {event.current_rsvp_count}/{event.max_capacity}
          </p>
          <p className="text-xs text-muted-foreground">{event.cost_label}</p>
        </div>
        <Separator orientation="vertical" className="hidden h-12 sm:block" />
        <div>
          <p className="text-sm text-muted-foreground">Interested</p>
          <p className="text-2xl font-semibold text-[hsl(var(--accent))]">
            {(event as { interested_count?: number }).interested_count ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">Not committed yet</p>
        </div>
        <Separator orientation="vertical" className="hidden h-12 sm:block" />
        <EventRsvp
          eventId={event.id}
          userId={user.id}
          allowWaitlist={event.allow_waitlist}
          initialStatus={(myRsvp?.status as "going" | "waitlist" | "interested") ?? null}
          isFull={goingFull}
        />
      </div>

      {canInvite ? (
        <section className="rounded-xl border bg-card/50 p-4">
          <h2 className="mb-2 text-sm font-semibold">Invite friends</h2>
          <p className="mb-3 text-xs text-muted-foreground">
            Only mutual friends receive invites. They&apos;ll see it under Friends → Event invites.
          </p>
          <InviteFriendsToEvent eventId={event.id} myId={user.id} friends={friendOptions} />
        </section>
      ) : null}

      <section className="prose prose-sm dark:prose-invert max-w-none">
        <h2 className="text-lg font-semibold">About</h2>
        <p className="whitespace-pre-wrap text-muted-foreground">{event.description || "No description."}</p>
        {event.dress_code ? (
          <p>
            <span className="font-medium text-foreground">Dress code:</span> {event.dress_code}
          </p>
        ) : null}
        {event.bring_items ? (
          <p>
            <span className="font-medium text-foreground">Bring:</span> {event.bring_items}
          </p>
        ) : null}
        {event.tags?.length ? (
          <div className="not-prose flex flex-wrap gap-1 pt-2">
            {event.tags.map((t: string) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
          </div>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Comments</h2>
        <EventCommentsSection
          eventId={event.id}
          userId={user.id}
          enabled={event.comments_enabled}
          initial={comments}
        />
      </section>

      {related?.length ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Related events</h2>
          <ul className="space-y-2">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/events/${r.id}`} className="text-sm font-medium text-[hsl(var(--accent))] underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
