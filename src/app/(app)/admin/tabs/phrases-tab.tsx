"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type BannedPhrase = Database["public"]["Tables"]["banned_phrases"]["Row"];

export default function PhrasesTab() {
  const [phrases, setPhrases] = useState<BannedPhrase[]>([]);
  const [loading, setLoading] = useState(true);
  const [phrase, setPhrase] = useState("");
  const [isRegex, setIsRegex] = useState(false);
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadPhrases();
  }, []);

  async function loadPhrases() {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("banned_phrases")
      .select("*")
      .order("severity", { ascending: false })
      .order("created_at", { ascending: false });

    setLoading(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    setPhrases(data || []);
  }

  async function handleAdd() {
    if (!phrase.trim()) {
      toast({ title: "Error", description: "Phrase cannot be empty", variant: "destructive" });
      return;
    }

    setAdding(true);
    const supabase = createClient();

    const { error } = await supabase.from("banned_phrases").insert({
      phrase: phrase.trim(),
      is_regex: isRegex,
      severity,
    });

    setAdding(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Phrase added" });
    setPhrase("");
    setIsRegex(false);
    setSeverity("medium");
    await loadPhrases();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this phrase?")) return;

    setDeleting(id);
    const supabase = createClient();

    const { error } = await supabase.from("banned_phrases").delete().eq("id", id);

    setDeleting(null);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Phrase deleted" });
    await loadPhrases();
  }

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading phrases...</div>;
  }

  const severityColors = {
    high: "destructive",
    medium: "secondary",
    low: "outline",
  } as const;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Add Banned Phrase</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="phrase">Phrase or Pattern</Label>
            <Input
              id="phrase"
              placeholder="e.g., 'profanity' or regex pattern"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isRegex"
              checked={isRegex}
              onCheckedChange={(checked) => setIsRegex(Boolean(checked))}
            />
            <Label htmlFor="isRegex" className="font-normal">
              Regex pattern
            </Label>
          </div>

          <div>
            <Label htmlFor="severity">Severity</Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as any)}>
              <SelectTrigger id="severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low (flag for review)</SelectItem>
                <SelectItem value="medium">Medium (flag for review)</SelectItem>
                <SelectItem value="high">High (block immediately)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleAdd} disabled={adding || !phrase.trim()}>
            {adding ? "Adding..." : "Add Phrase"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Banned Phrases ({phrases.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {phrases.length === 0 ? (
            <p className="text-sm text-muted-foreground">No banned phrases yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {phrases.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded border p-2 text-sm">
                  <div className="flex-1">
                    <div className="font-mono text-xs">{p.phrase}</div>
                    <div className="mt-1 flex gap-1">
                      <Badge variant={severityColors[p.severity]}>{p.severity}</Badge>
                      {p.is_regex && <Badge variant="outline">regex</Badge>}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(p.id)}
                    disabled={deleting === p.id}
                  >
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
