"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";
import { uploadPublicFile } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  title: z.string().min(3),
  description: z.string(),
  category: z.string().min(1),
  subcategory: z.string().optional(),
  host_type: z.enum(["individual", "organization"]),
  organization_name: z.string().optional(),
  location_name: z.string().min(1),
  location_details: z.string().optional(),
  map_address: z.string().optional(),
  event_date: z.string().min(1),
  start_time: z.string().min(1),
  end_time: z.string().optional(),
  timezone: z.string(),
  max_capacity: z.coerce.number().min(1).max(5000),
  allow_waitlist: z.boolean(),
  cost_label: z.string().min(1),
  dress_code: z.string().optional(),
  bring_items: z.string().optional(),
  tags: z.string().optional(),
  visibility: z.enum(["public", "school-only", "private"]),
  invite_permission: z.enum(["host_only", "any_invitee"]).optional(),
  comments_enabled: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  mode: "create" | "edit";
  eventId?: string;
  defaultValues?: Partial<FormValues> & { cover_image_url?: string | null };
  profileName: string;
  userId: string;
};

export function EventForm({ mode, eventId, defaultValues, profileName, userId }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      description: defaultValues?.description ?? "",
      category: defaultValues?.category ?? APP_CONFIG.DEFAULT_EVENT_CATEGORIES[0],
      subcategory: defaultValues?.subcategory ?? "",
      host_type: defaultValues?.host_type ?? "individual",
      organization_name: defaultValues?.organization_name ?? "",
      location_name: defaultValues?.location_name ?? "",
      location_details: defaultValues?.location_details ?? "",
      map_address: defaultValues?.map_address ?? "",
      event_date: defaultValues?.event_date ?? "",
      start_time: defaultValues?.start_time ?? "18:00",
      end_time: defaultValues?.end_time ?? "",
      timezone: defaultValues?.timezone ?? "America/New_York",
      max_capacity: defaultValues?.max_capacity ?? 50,
      allow_waitlist: defaultValues?.allow_waitlist ?? true,
      cost_label: defaultValues?.cost_label ?? "Free",
      dress_code: defaultValues?.dress_code ?? "",
      bring_items: defaultValues?.bring_items ?? "",
      tags: defaultValues?.tags ?? "",
      visibility: defaultValues?.visibility ?? "school-only",
      invite_permission: ((defaultValues as { invite_permission?: string })?.invite_permission === "any_invitee" ? "any_invitee" : "host_only") as "host_only" | "any_invitee",
      comments_enabled: defaultValues?.comments_enabled ?? true,
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    const supabase = createClient();
    let cover_image_url = defaultValues?.cover_image_url ?? null;
    if (file) {
      const { url, error } = await uploadPublicFile(supabase, file, "events");
      if (error) {
        toast({ title: "Image upload failed", description: error, variant: "destructive" });
        setLoading(false);
        return;
      }
      cover_image_url = url;
    }

    const tags = values.tags
      ? values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const host_display_name =
      values.host_type === "organization" && values.organization_name
        ? values.organization_name
        : profileName;

    const payload = {
      title: values.title,
      description: values.description,
      category: values.category,
      subcategory: values.subcategory || null,
      host_type: values.host_type,
      host_user_id: userId,
      host_display_name,
      organization_name: values.organization_name || null,
      cover_image_url,
      location_name: values.location_name,
      location_details: values.location_details || null,
      map_address: values.map_address?.trim() || null,
      event_date: values.event_date,
      start_time: values.start_time.length === 5 ? `${values.start_time}:00` : values.start_time,
      end_time: values.end_time
        ? values.end_time.length === 5
          ? `${values.end_time}:00`
          : values.end_time
        : null,
      timezone: values.timezone,
      max_capacity: values.max_capacity,
      allow_waitlist: values.allow_waitlist,
      cost_label: values.cost_label,
      dress_code: values.dress_code || null,
      bring_items: values.bring_items || null,
      tags,
      visibility: values.visibility,
      invite_permission: values.visibility === "private" ? (values.invite_permission ?? "host_only") : "host_only",
      comments_enabled: values.comments_enabled,
    };

    if (mode === "create") {
      const { data, error } = await supabase
        .from("events")
        .insert({ ...payload, status: "upcoming" as const })
        .select("id")
        .single();
      setLoading(false);
      if (error) {
        toast({ title: "Could not create event", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Event published" });
      router.push(`/events/${data.id}`);
      router.refresh();
      return;
    }

    const { error } = await supabase.from("events").update(payload).eq("id", eventId!);
    setLoading(false);
    if (error) {
      toast({ title: "Could not update", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Saved" });
    router.push(`/events/${eventId}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-xl space-y-6 pb-12">
      <div className="space-y-2">
        <Label>Cover image</Label>
        <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" {...form.register("title")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={4} {...form.register("description")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select
            value={form.watch("category")}
            onValueChange={(v) => form.setValue("category", v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APP_CONFIG.DEFAULT_EVENT_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="subcategory">Subcategory (optional)</Label>
          <Input id="subcategory" {...form.register("subcategory")} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Host type</Label>
          <Select
            value={form.watch("host_type")}
            onValueChange={(v) => form.setValue("host_type", v as FormValues["host_type"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="individual">Individual</SelectItem>
              <SelectItem value="organization">Organization</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="organization_name">Organization name</Label>
          <Input id="organization_name" {...form.register("organization_name")} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="location_name">Location</Label>
        <Input id="location_name" {...form.register("location_name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location_details">Location details</Label>
        <Input id="location_details" {...form.register("location_details")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="map_address">Full address for maps (optional)</Label>
        <Input
          id="map_address"
          placeholder="e.g. 123 Campus Dr, City, ST 00000"
          {...form.register("map_address")}
        />
        <p className="text-xs text-muted-foreground">
          Adds Google &amp; Apple Maps directions buttons on the event page.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="event_date">Date</Label>
          <Input id="event_date" type="date" {...form.register("event_date")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start_time">Start</Label>
          <Input id="start_time" type="time" {...form.register("start_time")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_time">End (optional)</Label>
          <Input id="end_time" type="time" {...form.register("end_time")} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="max_capacity">Max capacity</Label>
          <Input id="max_capacity" type="number" {...form.register("max_capacity")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cost_label">Cost</Label>
          <Input id="cost_label" placeholder="Free, $5, etc." {...form.register("cost_label")} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="waitlist"
          checked={form.watch("allow_waitlist")}
          onCheckedChange={(c) => form.setValue("allow_waitlist", Boolean(c))}
        />
        <Label htmlFor="waitlist" className="font-normal">
          Allow waitlist when full
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="comments"
          checked={form.watch("comments_enabled")}
          onCheckedChange={(c) => form.setValue("comments_enabled", Boolean(c))}
        />
        <Label htmlFor="comments" className="font-normal">
          Comments enabled
        </Label>
      </div>
      <div className="space-y-2">
        <Label>Visibility</Label>
        <Select
          value={form.watch("visibility")}
          onValueChange={(v) => form.setValue("visibility", v as FormValues["visibility"])}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="school-only">School only</SelectItem>
            <SelectItem value="public">Public</SelectItem>
            <SelectItem value="private">Private (invite-only)</SelectItem>
          </SelectContent>
        </Select>
        {form.watch("visibility") === "private" && (
          <div className="mt-2 space-y-2">
            <Label className="text-xs text-muted-foreground">Who can invite others?</Label>
            <Select
              value={form.watch("invite_permission") ?? "host_only"}
              onValueChange={(v) => form.setValue("invite_permission", v as "host_only" | "any_invitee")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="host_only">Only I can invite</SelectItem>
                <SelectItem value="any_invitee">Everybody invited can invite</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags (comma-separated)</Label>
        <Input id="tags" {...form.register("tags")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dress_code">Dress code</Label>
        <Input id="dress_code" {...form.register("dress_code")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bring_items">What to bring</Label>
        <Input id="bring_items" {...form.register("bring_items")} />
      </div>
      <Button type="submit" className="w-full brand" disabled={loading}>
        {loading ? "Saving…" : mode === "create" ? "Publish event" : "Save changes"}
      </Button>
    </form>
  );
}
