import { redirect } from "next/navigation";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { LobbyForm } from "@/components/live/lobby-form";

export default async function NewLobbyPage() {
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
        <h1 className="text-2xl font-bold">New lobby</h1>
        <p className="text-muted-foreground">{APP_CONFIG.LIVE_LABEL} — keep it short and urgent.</p>
      </div>
      <LobbyForm mode="create" profileName={display} userId={user.id} />
    </div>
  );
}
