"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function cancelLobbyAction(lobbyId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("live_lobbies")
    .update({ is_active: false, status: "ended" })
    .eq("id", lobbyId)
    .eq("host_user_id", user.id);
  revalidatePath(`/live/${lobbyId}`);
  revalidatePath("/live");
}
