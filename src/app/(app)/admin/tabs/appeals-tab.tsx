"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getAppeals, reviewAppeal } from "../moderation-actions";

interface Appeal {
  id: string;
  user_id: string;
  strike_id: string;
  message: string;
  status: "pending" | "approved" | "denied";
  created_at: string;
  profiles?: { username?: string; avatar_url?: string };
  user_strikes?: { reason?: string; strike_type?: string };
}

export default function AppealsTab() {
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("pending");
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    loadAppeals();
  }, [filter]);

  async function loadAppeals() {
    setLoading(true);
    const result = await getAppeals(filter || undefined);

    if (result.success) {
      setAppeals(result.data || []);
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }
    setLoading(false);
  }

  async function handleReview(id: string, approved: boolean) {
    setActioningId(id);
    const result = await reviewAppeal(id, approved, `Reviewed by admin`);
    setActioningId(null);

    if (result.success) {
      toast({
        title: approved ? "Appeal approved" : "Appeal denied",
      });
      await loadAppeals();
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }
  }

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading appeals...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">Filter:</span>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="denied">Denied</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{appeals.length} appeals</span>
      </div>

      {appeals.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No appeals found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {appeals.map((appeal) => (
            <Card key={appeal.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {appeal.profiles?.username ? `@${appeal.profiles.username}` : "Unknown user"}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Strike: {appeal.user_strikes?.strike_type || "unknown"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      appeal.status === "pending"
                        ? "default"
                        : appeal.status === "approved"
                          ? "outline"
                          : "secondary"
                    }
                  >
                    {appeal.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="rounded-lg border border-input bg-muted p-3 text-sm">
                  <p className="font-medium text-xs text-muted-foreground mb-1">User Message</p>
                  <p>{appeal.message}</p>
                </div>

                {appeal.user_strikes?.reason && (
                  <div className="rounded-lg border border-input p-3 text-sm">
                    <p className="font-medium text-xs text-muted-foreground mb-1">Strike Reason</p>
                    <p>{appeal.user_strikes.reason}</p>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  {new Date(appeal.created_at).toLocaleDateString()}
                </p>

                {appeal.status === "pending" && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => handleReview(appeal.id, true)}
                      disabled={actioningId === appeal.id}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReview(appeal.id, false)}
                      disabled={actioningId === appeal.id}
                    >
                      Deny
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
