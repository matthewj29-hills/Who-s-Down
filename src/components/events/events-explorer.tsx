"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Lock, Search } from "lucide-react";
import { ProfileLink } from "@/components/profile-link";
import { ProfileAvatar } from "@/components/profile-avatar";
import { APP_CONFIG } from "@/lib/config";
import { formatEventDateTime } from "@/lib/dates";
import { eventEndInstant, isEventPast } from "@/lib/event-timing";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type EventRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  event_date: string;
  start_time: string;
  location_name: string;
  host_user_id?: string;
  host_display_name: string;
  organization_name: string | null;
  current_rsvp_count: number;
  max_capacity: number;
  cover_image_url: string | null;
  tags: string[];
  visibility?: string;
  interested_count?: number;
  end_time?: string | null;
  timezone?: string | null;
};

export function EventsExplorer({
  initial,
  initialCategory,
  hostMap = {},
  listHorizon = "upcoming",
}: {
  initial: EventRow[];
  initialCategory?: string;
  hostMap?: Record<string, { username: string; full_name?: string; reputation_score?: number; avatar_url?: string; avatar_color?: string }>;
  /** Past tab: different default sort labels and ordering */
  listHorizon?: "upcoming" | "past";
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [sort, setSort] = useState<"soonest" | "popular" | "new">("soonest");

  const filtered = useMemo(() => {
    let rows = [...initial];
    if (category !== "all") rows = rows.filter((e) => e.category === category);
    if (q.trim()) {
      const s = q.toLowerCase();
      rows = rows.filter(
        (e) =>
          e.title.toLowerCase().includes(s) ||
          e.description.toLowerCase().includes(s) ||
          e.location_name.toLowerCase().includes(s)
      );
    }
    rows.sort((a, b) => {
      if (sort === "popular") return b.current_rsvp_count - a.current_rsvp_count;
      if (sort === "new") return b.id.localeCompare(a.id);
      if (listHorizon === "past") {
        return eventEndInstant(b).getTime() - eventEndInstant(a).getTime();
      }
      const ad = `${a.event_date}T${a.start_time}`;
      const bd = `${b.event_date}T${b.start_time}`;
      return ad.localeCompare(bd);
    });
    return rows;
  }, [initial, q, category, sort, listHorizon]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search title, description, location…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {APP_CONFIG.DEFAULT_EVENT_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="soonest">{listHorizon === "past" ? "Most recent" : "Soonest"}</SelectItem>
            <SelectItem value="popular">Most popular</SelectItem>
            <SelectItem value="new">Newest</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.length ? (
          filtered.map((e) => {
            const dt = formatEventDateTime(
              e.event_date,
              e.start_time,
              e.end_time ?? null,
              e.timezone ?? ""
            );
            const isPrivate = e.visibility === "private";
            const past = isEventPast({
              event_date: e.event_date,
              start_time: e.start_time,
              end_time: e.end_time,
              timezone: e.timezone,
            });
            return (
              <Card key={e.id} className="group h-full overflow-hidden transition-all hover:shadow-lg hover:border-[hsl(var(--accent))]/20">
                {e.cover_image_url ? (
                  <div className="relative aspect-[2/1] w-full overflow-hidden bg-muted">
                    <Image
                      src={e.cover_image_url}
                      alt=""
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, 50vw"
                    />
                    {isPrivate && (
                      <Badge variant="secondary" className="absolute right-2 top-2 gap-1 shadow-sm">
                        <Lock className="h-3 w-3" />
                        Private
                      </Badge>
                    )}
                  </div>
                ) : null}
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">{e.category}</Badge>
                      {past ? (
                        <Badge variant="outline" className="text-muted-foreground">
                          Past
                        </Badge>
                      ) : null}
                      {isPrivate && !e.cover_image_url && (
                        <Badge variant="outline" className="gap-1">
                          <Lock className="h-3 w-3" />
                          Private
                        </Badge>
                      )}
                    </div>
                    <span className="text-right text-xs text-muted-foreground">
                      <span className="block">
                        {e.current_rsvp_count}/{e.max_capacity} going
                      </span>
                      {typeof e.interested_count === "number" && e.interested_count > 0 ? (
                        <span className="block text-[hsl(var(--accent))]">{e.interested_count} interested</span>
                      ) : null}
                    </span>
                  </div>
                  <Link href={`/events/${e.id}`}>
                    <CardTitle className="line-clamp-2 hover:underline">{e.title}</CardTitle>
                    <CardDescription>
                      {dt.short} · {e.location_name}
                    </CardDescription>
                  </Link>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {e.host_user_id && hostMap[e.host_user_id] ? (
                      <>
                        <ProfileAvatar
                          avatarUrl={hostMap[e.host_user_id].avatar_url}
                          avatarColor={hostMap[e.host_user_id].avatar_color}
                          fullName={hostMap[e.host_user_id].full_name ?? e.host_display_name}
                          username={hostMap[e.host_user_id].username}
                          className="h-6 w-6"
                        />
                        <ProfileLink
                          username={hostMap[e.host_user_id].username}
                          displayName={e.host_display_name}
                          reputationScore={hostMap[e.host_user_id]?.reputation_score}
                        />
                      </>
                    ) : (
                      <span>Host: {e.host_display_name}</span>
                    )}
                  </div>
                </CardHeader>
              </Card>
            );
          })
        ) : (
          <Card className="border-dashed sm:col-span-2">
            <p className="p-8 text-center text-sm text-muted-foreground">
              {listHorizon === "past" ? "No past events match your filters." : "No upcoming events match your filters."}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
