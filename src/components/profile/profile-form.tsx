"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { uploadPublicFile } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { AvatarColorPicker } from "@/components/avatar-color-picker";

const schema = z.object({
  avatar_color: z.string().optional(),
  full_name: z.string().min(1),
  username: z.string().min(3).regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, underscore"),
  bio: z.string().optional(),
  year_in_school: z.string().optional(),
  organization_name: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function ProfileForm({
  userId,
  defaultValues,
}: {
  userId: string;
  defaultValues: FormValues & { avatar_url: string | null; avatar_color?: string | null };
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      avatar_color: defaultValues.avatar_color ?? "#3b82f6",
      full_name: defaultValues.full_name,
      username: defaultValues.username,
      bio: defaultValues.bio ?? "",
      year_in_school: defaultValues.year_in_school ?? "",
      organization_name: defaultValues.organization_name ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    const supabase = createClient();
    let avatar_url = defaultValues.avatar_url;
    if (file) {
      const { url, error } = await uploadPublicFile(supabase, file, "avatars");
      if (error) {
        toast({ title: "Avatar upload failed", description: error, variant: "destructive" });
        setLoading(false);
        return;
      }
      if (url) avatar_url = url;
    }
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: values.full_name.trim(),
        username: values.username.trim().toLowerCase(),
        bio: values.bio?.trim() || null,
        year_in_school: values.year_in_school?.trim() || null,
        organization_name: values.organization_name?.trim() || null,
        avatar_url,
        avatar_color: values.avatar_color || null,
      })
      .eq("id", userId);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t save profile", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Profile updated" });
    router.push("/profile");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-lg space-y-4">
      <div className="space-y-2">
        <Label>Avatar</Label>
        <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Label className="text-xs text-muted-foreground">Or pick a color (when no photo)</Label>
        <AvatarColorPicker
          value={form.watch("avatar_color")}
          onChange={(c) => form.setValue("avatar_color", c)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="full_name">Full name</Label>
        <Input id="full_name" {...form.register("full_name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input id="username" {...form.register("username")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" rows={3} {...form.register("bio")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="year">Year in school</Label>
        <Input id="year" placeholder="Sophomore, Grad, etc." {...form.register("year_in_school")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="org">Organization</Label>
        <Input id="org" {...form.register("organization_name")} />
      </div>
      <Button type="submit" className="brand" disabled={loading}>
        {loading ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
