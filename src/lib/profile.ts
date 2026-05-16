import type { SupabaseClient } from "@supabase/supabase-js";

export type Profile = {
  id: string;
  full_name: string;
  username: string;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  year_in_school: string | null;
  organization_name: string | null;
  is_admin: boolean;
  is_disabled: boolean;
};

export async function getProfile(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error) return { profile: null as Profile | null, error };
  return { profile: data as Profile, error: null };
}
