import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LobbyForm } from "@/components/live/lobby-form";
import { toDatetimeLocalValue } from "@/lib/datetime-local";
import { Button } from "@/components/ui/button";

export default async function EditLobbyPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: lobby } = await supabase.from("live_lobbies").select("*").eq("id", params.id).single();
  if (!lobby) notFound();
  if (lobby.host_user_id !== user.id) redirect(`/live/${params.id}`);

  const { data: profile } = await supabase.from("profiles").select("full_name, username").eq("id", user.id).single();
  const display = profile?.full_name || profile?.username || "Student";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Edit lobby</h1>
        <Button variant="outline" asChild>
          <Link href={`/live/${params.id}`}>Cancel</Link>
        </Button>
      </div>
      <LobbyForm
        mode="edit"
        lobbyId={params.id}
        userId={user.id}
        profileName={display}
        defaultValues={{
          title: lobby.title,
          category: lobby.category,
          description: lobby.description,
          location_name: lobby.location_name,
          map_address: (lobby as { map_address?: string | null }).map_address ?? "",
          starts_at: toDatetimeLocalValue(lobby.starts_at),
          end_at: toDatetimeLocalValue(lobby.end_at),
          max_people: lobby.max_people,
          skill_level: (lobby.skill_level as "beginner" | "intermediate" | "competitive" | null) ?? "none",
          requirements: lobby.requirements ?? "",
          contact_visibility: lobby.contact_visibility,
          tags: (lobby.tags as string[])?.join(", ") ?? "",
          visibility: ((lobby as { visibility?: string }).visibility ?? "school-only") as "public" | "school-only" | "private",
          invite_permission:
            (lobby as { invite_permission?: string }).invite_permission === "any_invitee" ? "any_invitee" : "host_only",
        }}
      />
    </div>
  );
}
