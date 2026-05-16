import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile/profile-form";
import { NotificationPreferences } from "@/components/notifications/notification-preferences";
import { Button } from "@/components/ui/button";

export default async function EditProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) redirect("/auth/login");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Edit profile</h1>
        <Button variant="outline" asChild>
          <Link href="/profile">Cancel</Link>
        </Button>
      </div>
      <ProfileForm
        userId={user.id}
        defaultValues={{
          full_name: profile.full_name,
          username: profile.username,
          bio: profile.bio ?? "",
          year_in_school: profile.year_in_school ?? "",
          organization_name: profile.organization_name ?? "",
          avatar_url: profile.avatar_url,
          avatar_color: (profile as { avatar_color?: string | null }).avatar_color ?? undefined,
        }}
      />

      {/* Notifications section */}
      <div className="pt-6 border-t">
        <NotificationPreferences />
      </div>
    </div>
  );
}
