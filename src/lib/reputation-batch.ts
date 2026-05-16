import type { SupabaseClient } from "@supabase/supabase-js";

/** Batch-fetch `reputation_score` for many profile ids (e.g. feed authors). */
export async function reputationScoreMap(
  supabase: SupabaseClient,
  userIds: string[]
): Promise<Record<string, number>> {
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  if (!unique.length) return {};
  const { data } = await supabase.from("profiles").select("id, reputation_score").in("id", unique);
  const out: Record<string, number> = {};
  for (const row of data ?? []) {
    const id = (row as { id: string }).id;
    const score = (row as { reputation_score?: number | null }).reputation_score;
    out[id] = typeof score === "number" ? score : 0;
  }
  return out;
}

/** Batch-fetch username + reputation (+ optional avatar) for profile links. */
export async function profileInfoMap(
  supabase: SupabaseClient,
  userIds: string[]
): Promise<
  Record<
    string,
    {
      username: string;
      reputation_score: number;
      full_name?: string | null;
      avatar_url?: string | null;
      avatar_color?: string | null;
    }
  >
> {
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  if (!unique.length) return {};
  const { data } = await supabase
    .from("profiles")
    .select("id, username, full_name, reputation_score, avatar_url, avatar_color")
    .in("id", unique);
  const out: Record<
    string,
    {
      username: string;
      reputation_score: number;
      full_name?: string | null;
      avatar_url?: string | null;
      avatar_color?: string | null;
    }
  > = {};
  for (const row of data ?? []) {
    const r = row as {
      id: string;
      username?: string | null;
      full_name?: string | null;
      reputation_score?: number | null;
      avatar_url?: string | null;
      avatar_color?: string | null;
    };
    out[r.id] = {
      username: r.username ?? "user",
      reputation_score: typeof r.reputation_score === "number" ? r.reputation_score : 0,
      full_name: r.full_name,
      avatar_url: r.avatar_url,
      avatar_color: r.avatar_color,
    };
  }
  return out;
}
