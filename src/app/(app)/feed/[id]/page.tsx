import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VoteButtons } from "@/components/feed/vote-buttons";
import { FeedComments, type FeedCommentRow } from "@/components/feed/feed-comments";
import { ShareButton } from "@/components/share-button";
import { ReportDialog } from "@/components/report-dialog";
import { DeletePostButton } from "@/components/feed/delete-post-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProfileLink } from "@/components/profile-link";

export default async function FeedPostPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: post } = await supabase.from("feed_posts").select("*").eq("id", params.id).single();
  if (!post || post.is_deleted) notFound();

  const { data: authorProfile } = await supabase
    .from("profiles")
    .select("username, reputation_score")
    .eq("id", post.author_user_id)
    .maybeSingle();

  const { data: myVote } = await supabase
    .from("feed_votes")
    .select("vote")
    .eq("post_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: commentsRaw } = await supabase
    .from("feed_comments")
    .select("id, body, created_at, user_id, profiles(username, full_name, reputation_score)")
    .eq("post_id", params.id)
    .order("created_at", { ascending: true });

  const comments = (commentsRaw ?? []) as unknown as FeedCommentRow[];

  const isAuthor = post.author_user_id === user.id;
  const media = (post.media_urls as string[]) ?? [];

  return (
    <article className="space-y-8 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {authorProfile?.username ? (
              <ProfileLink
                username={authorProfile.username}
                displayName={post.author_display_name}
                reputationScore={authorProfile.reputation_score}
              />
            ) : (
              <span className="font-medium text-foreground">{post.author_display_name}</span>
            )}
            <Badge variant="secondary">{post.category}</Badge>
          </div>
          {post.title ? <h1 className="text-3xl font-bold">{post.title}</h1> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <ShareButton path={`/feed/${post.id}`} />
          <ReportDialog targetType="feed_post" targetId={post.id} reporterId={user.id} />
          {isAuthor ? (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/feed/${post.id}/edit`}>Edit</Link>
              </Button>
              <DeletePostButton postId={post.id} />
            </>
          ) : null}
        </div>
      </div>

      {media[0] ? (
        <div className="relative aspect-video w-full max-w-2xl overflow-hidden rounded-xl bg-muted">
          <Image src={media[0]} alt="" fill className="object-cover" sizes="(max-width:768px) 100vw, 672px" />
        </div>
      ) : null}

      <p className="whitespace-pre-wrap text-base leading-relaxed text-muted-foreground">{post.body_text}</p>

      <VoteButtons
        postId={post.id}
        userId={user.id}
        score={post.score}
        up={post.upvote_count}
        down={post.downvote_count}
        initialVote={(myVote?.vote as "up" | "down") ?? null}
      />

      <section>
        <h2 className="mb-3 text-lg font-semibold">Comments</h2>
        <FeedComments postId={post.id} userId={user.id} initial={comments} />
      </section>
    </article>
  );
}
