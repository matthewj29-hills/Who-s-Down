import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventForm } from "@/components/events/event-form";
import { Button } from "@/components/ui/button";

function sliceTime(t: string | null) {
  if (!t) return "";
  return String(t).slice(0, 5);
}

export default async function EditEventPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: event } = await supabase.from("events").select("*").eq("id", params.id).single();
  if (!event) notFound();
  if (event.host_user_id !== user.id) redirect(`/events/${params.id}`);

  const { data: profile } = await supabase.from("profiles").select("full_name, username").eq("id", user.id).single();
  const display = profile?.full_name || profile?.username || "Student";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Edit event</h1>
        <Button variant="outline" asChild>
          <Link href={`/events/${params.id}`}>Cancel</Link>
        </Button>
      </div>
      <EventForm
        mode="edit"
        eventId={params.id}
        userId={user.id}
        profileName={display}
        defaultValues={{
          title: event.title,
          description: event.description,
          category: event.category,
          subcategory: event.subcategory ?? "",
          host_type: event.host_type,
          organization_name: event.organization_name ?? "",
          location_name: event.location_name,
          location_details: event.location_details ?? "",
          map_address: (event as { map_address?: string | null }).map_address ?? "",
          event_date: event.event_date,
          start_time: sliceTime(event.start_time),
          end_time: sliceTime(event.end_time),
          timezone: event.timezone,
          max_capacity: event.max_capacity,
          allow_waitlist: event.allow_waitlist,
          cost_label: event.cost_label,
          dress_code: event.dress_code ?? "",
          bring_items: event.bring_items ?? "",
          tags: (event.tags as string[])?.join(", ") ?? "",
          visibility: event.visibility,
          invite_permission: ((event as { invite_permission?: string }).invite_permission === "any_invitee" ? "any_invitee" : "host_only") as "host_only" | "any_invitee",
          comments_enabled: event.comments_enabled,
          cover_image_url: event.cover_image_url,
        }}
      />
    </div>
  );
}
