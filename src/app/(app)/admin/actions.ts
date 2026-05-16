"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!p?.is_admin) redirect("/home");
  return { supabase, user };
}

export async function hideReportedContent(
  targetType: string,
  targetId: string,
  reportId: string
) {
  const { supabase } = await requireAdmin();

  switch (targetType) {
    case "feed_post":
      await supabase.from("feed_posts").update({ is_hidden: true }).eq("id", targetId);
      break;
    case "feed_comment":
      await supabase.from("feed_comments").update({ is_hidden: true }).eq("id", targetId);
      break;
    case "event":
      await supabase.from("events").update({ is_hidden: true }).eq("id", targetId);
      break;
    case "event_comment":
      await supabase.from("event_comments").update({ is_hidden: true }).eq("id", targetId);
      break;
    case "lobby":
      await supabase.from("live_lobbies").update({ is_hidden: true, is_active: false }).eq("id", targetId);
      break;
    case "lobby_comment":
      await supabase.from("lobby_comments").update({ is_hidden: true }).eq("id", targetId);
      break;
    default:
      return;
  }

  await supabase.from("reports").update({ status: "resolved" }).eq("id", reportId);
  revalidatePath("/admin");
}

export async function dismissReport(reportId: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("reports").update({ status: "dismissed" }).eq("id", reportId);
  revalidatePath("/admin");
}

export async function disableUser(profileId: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("profiles").update({ is_disabled: true }).eq("id", profileId);
  revalidatePath("/admin");
}

export async function disableUserFormAction(formData: FormData) {
  const id = String(formData.get("profileId") ?? "").trim();
  if (id) await disableUser(id);
}
