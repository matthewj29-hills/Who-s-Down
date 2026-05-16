"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Search } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { lobbyUrgencyLabel } from "@/lib/dates";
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
import { isWithinInterval, parseISO } from "date-fns";
import { lobbyTimeFilterBounds } from "@/lib/dates";

export type LobbyRow = {
  id: string;
  title: string;
  category: string;
  location_name: string;
  starts_at: string;
  end_at: string;
  max_people: number;
  current_join_count: number;
  status: string;
  visibility?: string;
  interested_count?: number;
};

export function LiveExplorer({
  initial,
  listHorizon = "upcoming",
}: {
  initial: LobbyRow[];
  listHorizon?: "upcoming" | "past";
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [timeFilter, setTimeFilter] = useState<"all" | "now" | "today" | "tonight">("all");
  const [sort, setSort] = useState<"soonest" | "active">("soonest");

  const filtered = useMemo(() => {
    let rows = [...initial];
    if (category !== "all") rows = rows.filter((r) => r.category === category);
    if (q.trim()) {
      const s = q.toLowerCase();
      rows = rows.filter(
        (r) => r.title.toLowerCase().includes(s) || r.location_name.toLowerCase().includes(s)
      );
    }
    const bounds = listHorizon === "upcoming" ? lobbyTimeFilterBounds(timeFilter) : null;
    if (bounds) {
      rows = rows.filter((r) => {
        const start = parseISO(r.starts_at);
        try {
          return isWithinInterval(start, {
            start: parseISO(bounds.from),
            end: parseISO(bounds.to),
          });
        } catch {
          return true;
        }
      });
    }
    rows.sort((a, b) => {
      if (sort === "active") return b.current_join_count - a.current_join_count;
      if (listHorizon === "past") {
        return parseISO(b.end_at).getTime() - parseISO(a.end_at).getTime();
      }
      return a.starts_at.localeCompare(b.starts_at);
    });
    return rows;
  }, [initial, q, category, timeFilter, sort, listHorizon]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:flex-wrap">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search title or location…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full lg:w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {APP_CONFIG.DEFAULT_LOBBY_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {listHorizon === "upcoming" ? (
          <Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as typeof timeFilter)}>
            <SelectTrigger className="w-full lg:w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any time</SelectItem>
              <SelectItem value="now">Next ~2 hours</SelectItem>
              <SelectItem value="today">Later today</SelectItem>
              <SelectItem value="tonight">Tonight (5pm+)</SelectItem>
            </SelectContent>
          </Select>
        ) : null}
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-full lg:w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="soonest">{listHorizon === "past" ? "Most recent" : "Soonest"}</SelectItem>
            <SelectItem value="active">Most active</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.length ? (
          filtered.map((l) => {
            const u = lobbyUrgencyLabel(l.starts_at, l.end_at);
            const isPrivate = l.visibility === "private";
            const intCount = l.interested_count ?? 0;
            return (
              <Link key={l.id} href={`/live/${l.id}`}>
                <Card className="group h-full border-[hsl(var(--accent))]/15 transition-all hover:border-[hsl(var(--accent))]/30 hover:shadow-lg">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={u.variant}>{u.label}</Badge>
                      <Badge variant="outline">{l.category}</Badge>
                      {isPrivate ? (
                        <Badge variant="secondary" className="gap-1">
                          <Lock className="h-3 w-3" />
                          Private
                        </Badge>
                      ) : null}
                      <span className="ml-auto text-right text-xs font-medium text-muted-foreground tabular-nums">
                        <span className="block">
                          {l.current_join_count}/{l.max_people}
                        </span>
                        {intCount > 0 ? (
                          <span className="block font-normal text-[hsl(var(--accent))]">{intCount} interested</span>
                        ) : null}
                      </span>
                    </div>
                    <CardTitle className="line-clamp-2 group-hover:text-[hsl(var(--accent))]">{l.title}</CardTitle>
                    <CardDescription>{l.location_name || "Campus"}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })
        ) : (
          <Card className="border-dashed sm:col-span-2">
            <p className="p-8 text-center text-sm text-muted-foreground">
              {listHorizon === "past" ? "No past lobbies match your filters." : "No lobbies match your filters."}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
