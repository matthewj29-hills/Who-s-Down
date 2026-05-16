import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PostForm } from "@/components/feed/post-form";

export default async function NewPostPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: profile } = await supabase.from("profiles").select("full_name, username").eq("id", user.id).single();
  const display = profile?.full_name || profile?.username || "Student";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New post</h1>
        <p className="text-muted-foreground">Text or image — keep it campus-appropriate.</p>
      </div>
      <PostForm mode="create" userId={user.id} displayName={display} />
    </div>
  );
}
