"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export function FriendUsernameSearch({ myId }: { myId: string }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ id: string; username: string; full_name: string }[]>([]);

  async function search() {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, full_name")
      .neq("id", myId)
      .eq("is_disabled", false)
      .ilike("username", `%${term}%`)
      .limit(12);
    setLoading(false);
    if (error) {
      setResults([]);
      return;
    }
    setResults(data ?? []);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by username…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search())}
          />
        </div>
        <Button type="button" variant="secondary" onClick={search} disabled={loading}>
          Search
        </Button>
      </div>
      {results.length ? (
        <ul className="space-y-2">
          {results.map((p) => (
            <li key={p.id}>
              <Card className="flex items-center justify-between gap-2 p-3">
                <div>
                  <p className="font-medium">{p.full_name}</p>
                  <p className="text-sm text-muted-foreground">@{p.username}</p>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/profile/${encodeURIComponent(p.username)}`}>View</Link>
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      ) : q.trim().length >= 2 && !loading ? (
        <p className="text-sm text-muted-foreground">No matches.</p>
      ) : null}
    </div>
  );
}
