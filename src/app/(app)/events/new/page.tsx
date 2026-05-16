import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventForm } from "@/components/events/event-form";

export default async function NewEventPage() {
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
        <h1 className="text-2xl font-bold">New event</h1>
        <p className="text-muted-foreground">Share the details — students can RSVP instantly.</p>
      </div>
      <EventForm mode="create" profileName={display} userId={user.id} />
    </div>
  );
}
