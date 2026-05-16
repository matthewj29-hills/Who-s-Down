import Link from "next/link";
import { startOfDay, subDays } from "date-fns";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileLink } from "@/components/profile-link";
import { profileInfoMap } from "@/lib/reputation-batch";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: { sort?: string; category?: string; q?: string };
}) {
  const sort = searchParams.sort ?? "recent";
  const category = searchParams.category;
  const q = searchParams.q?.trim().toLowerCase();

  const supabase = await createClient();
  let query = supabase
    .from("feed_posts")
    .select(
      "id,title,body_text,category,score,upvote_count,downvote_count,comment_count,created_at,author_display_name,author_user_id,media_urls"
    )
    .eq("is_deleted", false)
    .eq("is_hidden", false);

  if (category && category !== "all") query = query.eq("category", category);

  const now = new Date();
  if (sort === "top_today") {
    query = query.gte("created_at", startOfDay(now).toISOString());
  } else if (sort === "top_week") {
    query = query.gte("created_at", subDays(now, 7).toISOString());
  }

  if (sort === "recent") query = query.order("created_at", { ascending: false });
  else query = query.order("score", { ascending: false });

  query = query.limit(80);
  const { data: raw } = await query;
  let rows = raw ?? [];
  if (q) {
    rows = rows.filter(
      (p) =>
        (p.title && p.title.toLowerCase().includes(q)) || p.body_text.toLowerCase().includes(q)
    );
  }

  const authorIds = rows.map((p) => p.author_user_id).filter(Boolean) as string[];
  const profileByUser = await profileInfoMap(supabase, authorIds);

  const sortLinks = [
    { key: "recent", label: "Recent" },
    { key: "top_today", label: "Top today" },
    { key: "top_week", label: "Top week" },
    { key: "top_all", label: "Top all time" },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{APP_CONFIG.FEED_LABEL}</h1>
          <p className="text-muted-foreground">Campus wall — memes, lost &amp; found, hype, discourse.</p>
        </div>
        <Button className="brand shrink-0" asChild>
          <Link href="/feed/new">New post</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {sortLinks.map((s) => (
          <Button
            key={s.key}
            asChild
            size="sm"
            variant={sort === s.key ? "default" : "outline"}
            className={sort === s.key ? "brand" : ""}
          >
            <Link
              href={`/feed?sort=${s.key}${category && category !== "all" ? `&category=${encodeURIComponent(category)}` : ""}`}
            >
              {s.label}
            </Link>
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant={!category || category === "all" ? "secondary" : "ghost"}>
          <Link href={`/feed?sort=${sort}`}>All categories</Link>
        </Button>
        {APP_CONFIG.DEFAULT_FEED_CATEGORIES.map((c) => (
          <Button
            key={c}
            asChild
            size="sm"
            variant={category === c ? "secondary" : "ghost"}
          >
            <Link href={`/feed?sort=${sort}&category=${encodeURIComponent(c)}`}>{c}</Link>
          </Button>
        ))}
      </div>

      <div className="grid gap-3">
        {rows.length ? (
          rows.map((p) => {
            const info = p.author_user_id ? profileByUser[p.author_user_id] : undefined;
            return (
              <Card key={p.id} className="transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {info ? (
                      <ProfileLink
                        username={info.username}
                        displayName={p.author_display_name}
                        reputationScore={info.reputation_score}
                        badgeClassName="font-normal"
                      />
                    ) : (
                      <span>{p.author_display_name}</span>
                    )}
                    <Badge variant="secondary">{p.category}</Badge>
                    <span>
                      ↑{p.upvote_count} ↓{p.downvote_count} · {p.comment_count} comments
                    </span>
                  </div>
                  <Link href={`/feed/${p.id}`} className="block">
                    {p.title ? <CardTitle className="text-lg hover:underline">{p.title}</CardTitle> : null}
                    <CardDescription className="line-clamp-3 whitespace-pre-wrap">
                      {p.body_text}
                    </CardDescription>
                  </Link>
                </CardHeader>
              </Card>
            );
          })
        ) : (
          <Card className="border-dashed">
            <p className="p-8 text-center text-sm text-muted-foreground">No posts match.</p>
          </Card>
        )}
      </div>
    </div>
  );
}
