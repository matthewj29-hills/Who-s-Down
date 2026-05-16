"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { APP_CONFIG } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  title: z.string().min(2),
  category: z.string(),
  description: z.string(),
  location_name: z.string().min(1),
  map_address: z.string().optional(),
  starts_at: z.string().min(1),
  end_at: z.string().min(1),
  max_people: z.coerce.number().min(2).max(100),
  skill_level: z.enum(["beginner", "intermediate", "competitive", "none"]),
  requirements: z.string().optional(),
  contact_visibility: z.enum(["none", "username_only", "email_visible"]),
  visibility: z.enum(["public", "school-only", "private"]),
  invite_permission: z.enum(["host_only", "any_invitee"]).optional(),
  tags: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  mode: "create" | "edit";
  lobbyId?: string;
  profileName: string;
  userId: string;
  defaultValues?: Partial<FormValues>;
};

export function LobbyForm({ mode, lobbyId, profileName, userId, defaultValues }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      category: defaultValues?.category ?? APP_CONFIG.DEFAULT_LOBBY_CATEGORIES[0],
      description: defaultValues?.description ?? "",
      location_name: defaultValues?.location_name ?? "",
      map_address: defaultValues?.map_address ?? "",
      starts_at: defaultValues?.starts_at ?? "",
      end_at: defaultValues?.end_at ?? "",
      max_people: defaultValues?.max_people ?? 6,
      skill_level: defaultValues?.skill_level ?? "none",
      requirements: defaultValues?.requirements ?? "",
      contact_visibility: defaultValues?.contact_visibility ?? "username_only",
      visibility: (defaultValues?.visibility as FormValues["visibility"]) ?? "school-only",
      invite_permission: ((defaultValues as { invite_permission?: string })?.invite_permission === "any_invitee"
        ? "any_invitee"
        : "host_only") as "host_only" | "any_invitee",
      tags: defaultValues?.tags ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    const supabase = createClient();
    const starts = new Date(values.starts_at).toISOString();
    const ends = new Date(values.end_at).toISOString();
    if (ends <= starts) {
      toast({ title: "End time must be after start", variant: "destructive" });
      setLoading(false);
      return;
    }
    const tags = values.tags
      ? values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    const payload = {
      title: values.title,
      category: values.category,
      description: values.description,
      host_user_id: userId,
      host_display_name: profileName,
      location_name: values.location_name,
      map_address: values.map_address?.trim() || null,
      starts_at: starts,
      end_at: ends,
      max_people: values.max_people,
      skill_level: values.skill_level === "none" ? null : values.skill_level,
      requirements: values.requirements || null,
      contact_visibility: values.contact_visibility,
      tags,
      is_active: true,
      status: "forming" as const,
      visibility: values.visibility,
      invite_permission: values.visibility === "private" ? (values.invite_permission ?? "host_only") : "host_only",
    };

    if (mode === "create") {
      const { data, error } = await supabase.from("live_lobbies").insert(payload).select("id").single();
      setLoading(false);
      if (error) {
        toast({ title: "Couldn’t create lobby", description: error.message, variant: "destructive" });
        return;
      }
      await supabase.from("lobby_participants").insert({ lobby_id: data.id, user_id: userId });
      toast({ title: "Lobby live" });
      router.push(`/live/${data.id}`);
      router.refresh();
      return;
    }

    const { error } = await supabase.from("live_lobbies").update(payload).eq("id", lobbyId!);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t save", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Saved" });
    router.push(`/live/${lobbyId}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-xl space-y-4 pb-12">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" placeholder="Need 2 for pickup at the gym" {...form.register("title")} />
      </div>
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
            {APP_CONFIG.DEFAULT_LOBBY_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Details</Label>
        <Textarea id="description" rows={3} {...form.register("description")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location_name">Location</Label>
        <Input id="location_name" {...form.register("location_name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="map_address">Full address for maps (optional)</Label>
        <Input
          id="map_address"
          placeholder="Street, city, state — for Google / Apple Maps"
          {...form.register("map_address")}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="starts_at">Starts</Label>
          <Input id="starts_at" type="datetime-local" {...form.register("starts_at")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_at">Ends / expires</Label>
          <Input id="end_at" type="datetime-local" {...form.register("end_at")} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="max_people">Max people (including you)</Label>
          <Input id="max_people" type="number" {...form.register("max_people")} />
        </div>
        <div className="space-y-2">
          <Label>Skill level</Label>
          <Select
            value={form.watch("skill_level")}
            onValueChange={(v) => form.setValue("skill_level", v as FormValues["skill_level"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Any</SelectItem>
              <SelectItem value="beginner">Beginner</SelectItem>
              <SelectItem value="intermediate">Intermediate</SelectItem>
              <SelectItem value="competitive">Competitive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Contact visibility</Label>
        <Select
          value={form.watch("contact_visibility")}
          onValueChange={(v) =>
            form.setValue("contact_visibility", v as FormValues["contact_visibility"])
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="username_only">Username only</SelectItem>
            <SelectItem value="email_visible">Email visible</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="requirements">Requirements (optional)</Label>
        <Input id="requirements" {...form.register("requirements")} />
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
      <Button type="submit" className="w-full brand" disabled={loading}>
        {loading ? "Saving…" : mode === "create" ? "Go live" : "Save"}
      </Button>
    </form>
  );
}
