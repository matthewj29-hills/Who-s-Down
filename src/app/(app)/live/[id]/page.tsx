import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { cancelLobbyAction } from "./actions";
import { format } from "date-fns";
import { lobbyUrgencyLabel } from "@/lib/dates";
import { LobbyJoin } from "@/components/live/lobby-join";
import { LobbyComments, type LobbyCommentRow } from "@/components/live/lobby-comments";
import { ShareButton } from "@/components/share-button";
import { ReportDialog } from "@/components/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapLinks } from "@/components/map-links";
import { InviteFriendsToLobby, type LobbyFriendOption } from "@/components/friends/invite-friends-to-lobby";
import { ProfileLink } from "@/components/profile-link";

export default async function LobbyDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: lobby } = await supabase.from("live_lobbies").select("*").eq("id", params.id).single();
  if (!lobby) notFound();

  const { data: hostProfile } = await supabase
    .from("profiles")
    .select("username, email, reputation_score")
    .eq("id", lobby.host_user_id)
    .single();

  const { data: friendshipRows } = await supabase
    .from("friendships")
    .select("user_low, user_high")
    .or(`user_low.eq.${user.id},user_high.eq.${user.id}`);

  const friendIds =
    friendshipRows?.map((row) => (row.user_low === user.id ? row.user_high : row.user_low)) ?? [];

  const { data: friendProfiles } = friendIds.length
    ? await supabase.from("profiles").select("id, username, full_name").in("id", friendIds).order("full_name")
    : { data: [] as { id: string; username: string; full_name: string }[] };

  const { data: existingLobbyInvs } = await supabase
    .from("lobby_invites")
    .select("invitee_id")
    .eq("lobby_id", params.id);

  const lobbyInvitedSet = new Set((existingLobbyInvs ?? []).map((r) => r.invitee_id));

  const lobbyFriendOptions: LobbyFriendOption[] =
    friendProfiles?.map((p) => ({
      id: p.id,
      username: p.username,
      full_name: p.full_name,
      alreadyInvited: lobbyInvitedSet.has(p.id),
    })) ?? [];

  const iAmInvited = lobbyInvitedSet.has(user.id);

  const { data: parts } = await supabase
    .from("lobby_participants")
    .select("user_id, profiles(username, full_name, reputation_score)")
    .eq("lobby_id", params.id);

  const { data: mine } = await supabase
    .from("lobby_participants")
    .select("id")
    .eq("lobby_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: interestedRow } = await supabase
    .from("lobby_interested")
    .select("id")
    .eq("lobby_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: commentsRaw } = await supabase
    .from("lobby_comments")
    .select("id, body, created_at, profiles(username, full_name, reputation_score)")
    .eq("lobby_id", params.id)
    .order("created_at", { ascending: true });

  const comments = (commentsRaw ?? []) as unknown as LobbyCommentRow[];

  const now = new Date();
  const ended = now > new Date(lobby.end_at);
  const u = lobbyUrgencyLabel(lobby.starts_at, lobby.end_at);
  const isHost = lobby.host_user_id === user.id;
  const isFull = lobby.current_join_count >= lobby.max_people;
  const canInviteLobby =
    isHost ||
    ((lobby as { visibility?: string; invite_permission?: string }).visibility === "private" &&
      (lobby as { invite_permission?: string }).invite_permission === "any_invitee" &&
      iAmInvited);
  const interestedTotal = (lobby as { interested_count?: number }).interested_count ?? 0;

  let contact = "";
  if (lobby.contact_visibility === "username_only") contact = hostProfile?.username ?? "";
  if (lobby.contact_visibility === "email_visible") contact = hostProfile?.email ?? "";

  return (
    <article className="space-y-8 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant={u.variant}>{u.label}</Badge>
            <Badge variant="outline">{lobby.category}</Badge>
            <Badge variant="secondary">
              {lobby.current_join_count}/{lobby.max_people} going
            </Badge>
            <Badge variant="outline" className="border-[hsl(var(--accent))]/30 text-[hsl(var(--accent))]">
              {interestedTotal} interested
            </Badge>
            {(lobby as { visibility?: string }).visibility === "private" ? (
              <Badge variant="secondary" className="gap-1">
                <Lock className="h-3 w-3" />
                Private
              </Badge>
            ) : null}
          </div>
          <h1 className="text-3xl font-bold">{lobby.title}</h1>
          <p className="text-muted-foreground">
            {format(new Date(lobby.starts_at), "EEE MMM d · h:mm a")} –{" "}
            {format(new Date(lobby.end_at), "h:mm a")}
          </p>
          <p className="text-sm">{lobby.location_name}</p>
          {(lobby as { map_address?: string | null }).map_address ? (
            <MapLinks address={(lobby as { map_address: string }).map_address} className="mt-2" />
          ) : null}
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Host:{" "}
            {hostProfile?.username ? (
              <ProfileLink
                username={hostProfile.username}
                displayName={lobby.host_display_name}
                reputationScore={hostProfile.reputation_score}
              />
            ) : (
              <span className="font-medium text-foreground">{lobby.host_display_name}</span>
            )}
          </p>
          {lobby.contact_visibility !== "none" && contact ? (
            <p className="text-sm">
              Contact: <span className="font-mono text-xs">{contact}</span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <ShareButton path={`/live/${lobby.id}`} />
          <ReportDialog targetType="lobby" targetId={lobby.id} reporterId={user.id} />
          {isHost ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/live/${lobby.id}/edit`}>Edit</Link>
              </Button>
              <form action={cancelLobbyAction.bind(null, lobby.id)}>
                <Button type="submit" variant="destructive" size="sm">
                  Cancel lobby
                </Button>
              </form>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
        <LobbyJoin
          lobbyId={lobby.id}
          userId={user.id}
          isHost={isHost}
          joined={Boolean(mine)}
          interested={Boolean(interestedRow)}
          isFull={isFull}
          ended={ended}
        />
      </div>

      {canInviteLobby ? (
        <section className="rounded-xl border bg-card/50 p-4">
          <h2 className="mb-2 text-sm font-semibold">Invite friends</h2>
          <p className="mb-3 text-xs text-muted-foreground">
            Only mutual friends get an invite. They see it under Friends → Lobby invites.
          </p>
          <InviteFriendsToLobby lobbyId={lobby.id} friends={lobbyFriendOptions} />
        </section>
      ) : null}

      <section>
        <h2 className="mb-2 text-lg font-semibold">Details</h2>
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{lobby.description || "—"}</p>
        {lobby.skill_level ? (
          <p className="mt-2 text-sm">
            <span className="font-medium">Skill:</span> {lobby.skill_level}
          </p>
        ) : null}
        {lobby.requirements ? (
          <p className="mt-1 text-sm">
            <span className="font-medium">Requirements:</span> {lobby.requirements}
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Going</h2>
        <ul className="space-y-1 text-sm text-muted-foreground">
          {(parts ?? []).map((p) => {
            const prof = p.profiles;
            const profile = Array.isArray(prof) ? prof[0] : prof;
            return (
              <li key={p.user_id}>
                {profile?.username ? (
                  <ProfileLink
                    username={profile.username}
                    displayName={profile.full_name || profile.username || "Student"}
                    reputationScore={profile.reputation_score}
                  />
                ) : (
                  <span>{profile?.full_name || profile?.username || "Student"}</span>
                )}
              </li>
            );
          })}
          {!parts?.length ? <li>No one yet — be the first.</li> : null}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Lobby chat</h2>
        <LobbyComments lobbyId={lobby.id} userId={user.id} initial={comments} />
      </section>
    </article>
  );
}
