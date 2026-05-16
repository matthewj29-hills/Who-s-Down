import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PostForm } from "@/components/feed/post-form";
import { Button } from "@/components/ui/button";

export default async function EditPostPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: post } = await supabase.from("feed_posts").select("*").eq("id", params.id).single();
  if (!post) notFound();
  if (post.author_user_id !== user.id) redirect(`/feed/${params.id}`);

  const { data: profile } = await supabase.from("profiles").select("full_name, username").eq("id", user.id).single();
  const display = profile?.full_name || profile?.username || "Student";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Edit post</h1>
        <Button variant="outline" asChild>
          <Link href={`/feed/${params.id}`}>Cancel</Link>
        </Button>
      </div>
      <PostForm
        mode="edit"
        postId={params.id}
        userId={user.id}
        displayName={display}
        defaultValues={{
          title: post.title ?? "",
          body_text: post.body_text,
          category: post.category,
          tags: (post.tags as string[])?.join(", ") ?? "",
          media_urls: (post.media_urls as string[]) ?? [],
        }}
      />
    </div>
  );
}
