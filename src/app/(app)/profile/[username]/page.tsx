import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FriendActionButton } from "@/components/friends/friend-action-button";
import { ProfileAvatar } from "@/components/profile-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { FriendRelationship } from "@/lib/friends";
import { ReputationBadge } from "@/components/reputation-badge";

export default async function PublicProfilePage({ params }: { params: { username: string } }) {
  const username = decodeURIComponent(params.username).toLowerCase();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: target } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();

  if (!target) notFound();

  if (target.id === user.id) redirect("/profile");

  const lo = user.id < target.id ? user.id : target.id;
  const hi = user.id < target.id ? target.id : user.id;

  const { data: friendship } = await supabase
    .from("friendships")
    .select("id")
    .eq("user_low", lo)
    .eq("user_high", hi)
    .maybeSingle();

  let relationship: FriendRelationship = "none";
  let incomingRequestId: string | null = null;

  if (friendship) {
    relationship = "friends";
  } else {
    const { data: outReq } = await supabase
      .from("friend_requests")
      .select("id, status")
      .eq("from_user_id", user.id)
      .eq("to_user_id", target.id)
      .maybeSingle();

    const { data: inReq } = await supabase
      .from("friend_requests")
      .select("id")
      .eq("from_user_id", target.id)
      .eq("to_user_id", user.id)
      .eq("status", "pending")
      .maybeSingle();

    if (inReq?.id) {
      relationship = "pending_in";
      incomingRequestId = inReq.id;
    } else if (outReq?.status === "pending") {
      relationship = "pending_out";
    } else if (outReq?.status === "declined") {
      relationship = "declined";
    }
  }

  const { data: posts } = await supabase
    .from("feed_posts")
    .select("id, title, body_text, score, created_at")
    .eq("author_user_id", target.id)
    .eq("is_deleted", false)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(6);

  return (
    <div className="space-y-8 pb-12">
      <div className="overflow-hidden rounded-2xl border border-[hsl(var(--accent))]/10 bg-gradient-to-br from-card via-card to-[hsl(var(--accent))]/5 p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <ProfileAvatar
              avatarUrl={target.avatar_url}
              avatarColor={(target as { avatar_color?: string | null }).avatar_color}
              fullName={target.full_name}
              username={target.username}
              className="h-24 w-24 border-4 border-background shadow-lg"
            />
            <div>
            <h1 className="text-2xl font-bold">{target.full_name}</h1>
            <p className="text-muted-foreground">@{target.username}</p>
            {typeof (target as { reputation_score?: number }).reputation_score === "number" ? (
              <div className="mt-2">
                <ReputationBadge
                  score={(target as { reputation_score: number }).reputation_score}
                  showTooltip
                />
              </div>
            ) : null}
            {target.bio ? <p className="mt-2 max-w-prose text-sm text-muted-foreground">{target.bio}</p> : null}
            <div className="mt-3">
              <FriendActionButton
                targetUserId={target.id}
                myId={user.id}
                incomingRequestId={incomingRequestId}
                relationship={relationship}
              />
            </div>
            </div>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link href="/friends">Friends</Link>
          </Button>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Posts</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {posts?.length ? (
            posts.map((p) => (
              <Link key={p.id} href={`/feed/${p.id}`}>
                <Card className="hover:bg-muted/40">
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
            <p className="text-sm text-muted-foreground">No public posts yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
