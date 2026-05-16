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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  title: z.string().optional(),
  body_text: z.string().min(1, "Say something"),
  category: z.string(),
  tags: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function PostForm({
  userId,
  displayName,
  mode,
  postId,
  defaultValues,
}: {
  userId: string;
  displayName: string;
  mode: "create" | "edit";
  postId?: string;
  defaultValues?: Partial<FormValues> & { media_urls?: string[] };
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      body_text: defaultValues?.body_text ?? "",
      category: defaultValues?.category ?? APP_CONFIG.DEFAULT_FEED_CATEGORIES[0],
      tags: defaultValues?.tags ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    const supabase = createClient();
    let media_urls = defaultValues?.media_urls ?? [];
    if (file) {
      const { url, error } = await uploadPublicFile(supabase, file, "feed");
      if (error) {
        toast({ title: "Upload failed", description: error, variant: "destructive" });
        setLoading(false);
        return;
      }
      if (url) media_urls = [...media_urls, url];
    }
    const tags = values.tags
      ? values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    const post_type: "text" | "image" | "mixed" =
      media_urls.length && values.body_text.trim() ? "mixed" : media_urls.length ? "image" : "text";

    const payload = {
      author_user_id: userId,
      author_display_name: displayName,
      title: values.title?.trim() || null,
      body_text: values.body_text.trim(),
      media_urls,
      post_type,
      category: values.category,
      tags,
    };

    if (mode === "create") {
      const { data, error } = await supabase.from("feed_posts").insert(payload).select("id").single();
      setLoading(false);
      if (error) {
        toast({ title: "Couldn’t post", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Posted" });
      router.push(`/feed/${data.id}`);
      router.refresh();
      return;
    }

    const { error } = await supabase.from("feed_posts").update(payload).eq("id", postId!);
    setLoading(false);
    if (error) {
      toast({ title: "Couldn’t save", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Saved" });
    router.push(`/feed/${postId}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-xl space-y-4 pb-12">
      <div className="space-y-2">
        <Label>Image (optional)</Label>
        <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Title (optional)</Label>
        <Input id="title" {...form.register("title")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Body</Label>
        <Textarea id="body" rows={5} {...form.register("body_text")} />
      </div>
      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={form.watch("category")} onValueChange={(v) => form.setValue("category", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {APP_CONFIG.DEFAULT_FEED_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags (comma-separated)</Label>
        <Input id="tags" {...form.register("tags")} />
      </div>
      <Button type="submit" className="w-full brand" disabled={loading}>
        {loading ? "Saving…" : mode === "create" ? "Post to campus" : "Save"}
      </Button>
    </form>
  );
}
