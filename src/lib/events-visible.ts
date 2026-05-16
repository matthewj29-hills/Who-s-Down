import type { SupabaseClient } from "@supabase/supabase-js";

/** Fetch event IDs visible to the user: public/school-only OR private where user is host or invited. */
export async function visibleEventIds(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data: publicEvents } = await supabase
    .from("events")
    .select("id")
    .in("visibility", ["public", "school-only"])
    .eq("is_hidden", false)
    .neq("status", "cancelled");

  const { data: privateEvents } = await supabase
    .from("events")
    .select("id")
    .eq("visibility", "private")
    .eq("is_hidden", false)
    .neq("status", "cancelled")
    .or(`host_user_id.eq.${userId}`);

  const { data: invitedTo } = await supabase
    .from("event_invites")
    .select("event_id")
    .eq("invitee_id", userId);

  const publicIds = new Set((publicEvents ?? []).map((e) => e.id));
  const hostPrivateIds = new Set((privateEvents ?? []).map((e) => e.id));
  const invitedIds = new Set((invitedTo ?? []).map((i) => i.event_id));

  const allVisible = new Set(Array.from(publicIds));
  Array.from(hostPrivateIds).forEach((id) => allVisible.add(id));
  Array.from(invitedIds).forEach((id) => allVisible.add(id));

  return Array.from(allVisible);
}
