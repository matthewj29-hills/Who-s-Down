import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { ReputationBadge } from "@/components/reputation-badge";
import { createClient } from "@/lib/supabase/server";
import { FriendUsernameSearch } from "@/components/friends/friend-username-search";
import { ProfileLink } from "@/components/profile-link";
import { ProfileAvatar } from "@/components/profile-avatar";
import { FriendRequestRow } from "@/components/friends/friend-request-row";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function FriendsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: friendships } = await supabase
    .from("friendships")
    .select("user_low, user_high")
    .or(`user_low.eq.${user.id},user_high.eq.${user.id}`);

  const friendIds = new Set<string>();
  for (const row of friendships ?? []) {
    friendIds.add(row.user_low === user.id ? row.user_high : row.user_low);
  }

  const { data: friendProfiles } = friendIds.size
    ? await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url, avatar_color, reputation_score")
        .in("id", Array.from(friendIds))
        .order("full_name")
    : { data: [] as { id: string; username: string; full_name: string; avatar_url: string | null; avatar_color?: string | null; reputation_score?: number }[] };

  const { data: incomingRaw } = await supabase
    .from("friend_requests")
    .select("id, from_user_id")
    .eq("to_user_id", user.id)
    .eq("status", "pending");

  const incomingFromIds = Array.from(new Set((incomingRaw ?? []).map((r) => r.from_user_id)));
  const { data: incomingProfiles } = incomingFromIds.length
    ? await supabase.from("profiles").select("id, username, full_name").in("id", incomingFromIds)
    : { data: [] as { id: string; username: string; full_name: string }[] };

  const incomingRows =
    incomingRaw?.map((r) => {
      const prof = incomingProfiles?.find((p) => p.id === r.from_user_id);
      return {
        id: r.id,
        username: prof?.username ?? "user",
        fullName: prof?.full_name ?? "",
      };
    }) ?? [];

  const { data: outgoingRaw } = await supabase
    .from("friend_requests")
    .select("id, to_user_id")
    .eq("from_user_id", user.id)
    .eq("status", "pending");

  const outgoingToIds = Array.from(new Set((outgoingRaw ?? []).map((r) => r.to_user_id)));
  const { data: outgoingProfiles } = outgoingToIds.length
    ? await supabase.from("profiles").select("id, username, full_name").in("id", outgoingToIds)
    : { data: [] as { id: string; username: string; full_name: string }[] };

  const outgoingRows =
    outgoingRaw?.map((r) => {
      const prof = outgoingProfiles?.find((p) => p.id === r.to_user_id);
      return {
        id: r.id,
        to_user_id: r.to_user_id,
        username: prof?.username ?? "user",
        fullName: prof?.full_name ?? "",
      };
    }) ?? [];

  const { data: eventInvitesRaw } = await supabase
    .from("event_invites")
    .select("id, event_id, inviter_id")
    .eq("invitee_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const eventIds = Array.from(new Set((eventInvitesRaw ?? []).map((e) => e.event_id)));
  const inviterIds = Array.from(new Set((eventInvitesRaw ?? []).map((e) => e.inviter_id)));

  const { data: inviteEvents } = eventIds.length
    ? await supabase.from("events").select("id, title, event_date").in("id", eventIds)
    : { data: [] as { id: string; title: string; event_date: string }[] };

  const { data: inviters } = inviterIds.length
    ? await supabase.from("profiles").select("id, full_name, username, reputation_score").in("id", inviterIds)
    : { data: [] as { id: string; full_name: string; username: string; reputation_score?: number }[] };

  const eventInvitesList =
    eventInvitesRaw?.map((inv) => {
      const ev = inviteEvents?.find((e) => e.id === inv.event_id);
      const inviter = inviters?.find((p) => p.id === inv.inviter_id);
      return { ...inv, event: ev, inviter };
    }) ?? [];

  const { data: lobbyInvitesRaw } = await supabase
    .from("lobby_invites")
    .select("id, lobby_id, inviter_id")
    .eq("invitee_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const lobbyIds = Array.from(new Set((lobbyInvitesRaw ?? []).map((e) => e.lobby_id)));
  const lobbyInviterIds = Array.from(new Set((lobbyInvitesRaw ?? []).map((e) => e.inviter_id)));

  const { data: inviteLobbies } = lobbyIds.length
    ? await supabase.from("live_lobbies").select("id, title, starts_at").in("id", lobbyIds)
    : { data: [] as { id: string; title: string; starts_at: string }[] };

  const { data: lobbyInviters } = lobbyInviterIds.length
    ? await supabase.from("profiles").select("id, full_name, username, reputation_score").in("id", lobbyInviterIds)
    : { data: [] as { id: string; full_name: string; username: string; reputation_score?: number }[] };

  const lobbyInvitesList =
    lobbyInvitesRaw?.map((inv) => {
      const lobby = inviteLobbies?.find((l) => l.id === inv.lobby_id);
      const inviter = lobbyInviters?.find((p) => p.id === inv.inviter_id);
      return { ...inv, lobby, inviter };
    }) ?? [];

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold">Friends</h1>
        <p className="text-muted-foreground">Mutual friends only — accept requests to connect.</p>
      </div>

      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="friends">Friends</TabsTrigger>
          <TabsTrigger value="requests">
            Requests
            {incomingRows.length ? (
              <span className="ml-1 rounded-full bg-[hsl(var(--accent))] px-1.5 text-[10px] text-[hsl(var(--accent-foreground))]">
                {incomingRows.length}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="find">Find</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-4 space-y-4">
          {friendProfiles?.length ? (
            <ul className="space-y-2">
              {friendProfiles.map((p) => (
                <li key={p.id}>
                  <Link href={`/profile/${encodeURIComponent(p.username)}`}>
                    <Card className="transition-colors hover:bg-muted/40">
                      <CardHeader className="flex flex-row items-center gap-3 py-3">
                        <ProfileAvatar
                          avatarUrl={p.avatar_url}
                          avatarColor={p.avatar_color}
                          fullName={p.full_name}
                          username={p.username}
                          className="h-10 w-10 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-base font-medium">
                          {p.full_name}{" "}
                          <span className="text-sm font-normal text-muted-foreground">@{p.username}</span>
                          {typeof p.reputation_score === "number" ? (
                            <ReputationBadge score={p.reputation_score} showTooltip className="text-[10px]" />
                          ) : null}
                        </CardTitle>
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <UserPlus className="h-8 w-8 opacity-50" />
                <p>No friends yet. Use Find or open someone&apos;s profile to add them.</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Event invites</CardTitle>
              <CardDescription>Friends who invited you to events</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {eventInvitesList.some((x) => x.event) ? (
                eventInvitesList.map((inv) =>
                  inv.event ? (
                    <div
                      key={inv.id}
                      className="flex flex-col gap-1 rounded-lg border bg-muted/20 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-medium">{inv.event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          From{" "}
                          {inv.inviter?.username ? (
                            <ProfileLink
                              username={inv.inviter.username}
                              displayName={inv.inviter.full_name || inv.inviter.username}
                              reputationScore={inv.inviter.reputation_score}
                            />
                          ) : (
                            inv.inviter?.full_name || inv.inviter?.username || "Friend"
                          )}
                        </p>
                      </div>
                      <Link
                        href={`/events/${inv.event.id}`}
                        className="text-sm font-medium text-[hsl(var(--accent))] underline"
                      >
                        View event
                      </Link>
                    </div>
                  ) : null
                )
              ) : (
                <p className="text-sm text-muted-foreground">No invites right now.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lobby invites</CardTitle>
              <CardDescription>Friends who invited you to live lobbies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {lobbyInvitesList.some((x) => x.lobby) ? (
                lobbyInvitesList.map((inv) =>
                  inv.lobby ? (
                    <div
                      key={inv.id}
                      className="flex flex-col gap-1 rounded-lg border bg-muted/20 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-medium">{inv.lobby.title}</p>
                        <p className="text-xs text-muted-foreground">
                          From{" "}
                          {inv.inviter?.username ? (
                            <ProfileLink
                              username={inv.inviter.username}
                              displayName={inv.inviter.full_name || inv.inviter.username}
                              reputationScore={inv.inviter.reputation_score}
                            />
                          ) : (
                            inv.inviter?.full_name || inv.inviter?.username || "Friend"
                          )}
                        </p>
                      </div>
                      <Link
                        href={`/live/${inv.lobby.id}`}
                        className="text-sm font-medium text-[hsl(var(--accent))] underline"
                      >
                        View lobby
                      </Link>
                    </div>
                  ) : null
                )
              ) : (
                <p className="text-sm text-muted-foreground">No lobby invites right now.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="requests" className="mt-4 space-y-6">
          <div>
            <h2 className="mb-2 text-sm font-semibold">Incoming</h2>
            {incomingRows.length ? (
              <ul className="space-y-2">
                {incomingRows.map((r) => (
                  <FriendRequestRow
                    key={r.id}
                    mode="incoming"
                    requestId={r.id}
                    username={r.username}
                    fullName={r.fullName}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No pending requests.</p>
            )}
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Sent</h2>
            {outgoingRows.length ? (
              <ul className="space-y-2">
                {outgoingRows.map((r) => (
                  <FriendRequestRow
                    key={r.id}
                    mode="outgoing"
                    requestId={r.id}
                    targetUserId={r.to_user_id}
                    username={r.username}
                    fullName={r.fullName}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No outgoing requests.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="find" className="mt-4">
          <FriendUsernameSearch myId={user.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
