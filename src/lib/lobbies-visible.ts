import type { SupabaseClient } from "@supabase/supabase-js";

/** Lobby IDs visible: public/school-only OR private where host or invited. */
export async function visibleLobbyIds(supabase: SupabaseClient, userId: string): Promise<string[]> {
  const { data: publicLobbies } = await supabase
    .from("live_lobbies")
    .select("id")
    .in("visibility", ["public", "school-only"])
    .eq("is_hidden", false)
    .eq("is_active", true);

  const { data: privateLobbies } = await supabase
    .from("live_lobbies")
    .select("id")
    .eq("visibility", "private")
    .eq("is_hidden", false)
    .eq("is_active", true)
    .or(`host_user_id.eq.${userId}`);

  const { data: invitedTo } = await supabase
    .from("lobby_invites")
    .select("lobby_id")
    .eq("invitee_id", userId);

  const publicIds = new Set((publicLobbies ?? []).map((e) => e.id));
  const hostPrivateIds = new Set((privateLobbies ?? []).map((e) => e.id));
  const invitedIds = new Set((invitedTo ?? []).map((i) => i.lobby_id));

  const allVisible = new Set(Array.from(publicIds));
  Array.from(hostPrivateIds).forEach((id) => allVisible.add(id));
  Array.from(invitedIds).forEach((id) => allVisible.add(id));

  return Array.from(allVisible);
}
