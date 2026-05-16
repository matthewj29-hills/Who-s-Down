"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  getReportQueue,
  dismissReport,
  hideContentAndWarn,
  restrictUser,
  banUser,
} from "../moderation-actions";
import type { Database } from "@/lib/supabase/types";

type Report = Database["public"]["Tables"]["reports"]["Row"] & {
  profiles?: {
    username?: string;
    avatar_url?: string;
  };
};

export default function ReportsTab() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("pending");
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, [filter]);

  async function loadReports() {
    setLoading(true);
    const result = await getReportQueue(filter || undefined);
    if (result.success) {
      setReports(result.data || []);
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }
    setLoading(false);
  }

  async function handleDismiss(id: string) {
    setActioningId(id);
    const result = await dismissReport(id);
    setActioningId(null);

    if (result.success) {
      toast({ title: "Report dismissed" });
      await loadReports();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleHideAndWarn(report: Report) {
    if (!report.target_user_id) {
      toast({ title: "Error", description: "Target user not found", variant: "destructive" });
      return;
    }

    setActioningId(report.id);
    const result = await hideContentAndWarn(
      report.id,
      report.target_type,
      report.target_id.toString(),
      report.target_user_id.toString()
    );
    setActioningId(null);

    if (result.success) {
      toast({ title: "Content hidden & warning issued" });
      await loadReports();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleRestrict(report: Report, type: "24h" | "7d") {
    if (!report.target_user_id) return;

    setActioningId(report.id);
    const result = await restrictUser(report.target_user_id.toString(), type);
    setActioningId(null);

    if (result.success) {
      toast({ title: `User restricted for ${type}` });
      await loadReports();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleBan(report: Report) {
    if (!report.target_user_id) return;

    setActioningId(report.id);
    const result = await banUser(
      report.target_user_id.toString(),
      `Report: ${report.reason}`
    );
    setActioningId(null);

    if (result.success) {
      toast({ title: "User banned" });
      await loadReports();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading reports...</div>;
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
            <SelectItem value="reviewed">Reviewed</SelectItem>
            <SelectItem value="actioned">Actioned</SelectItem>
            <SelectItem value="dismissed">Dismissed</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{reports.length} reports</span>
      </div>

      {reports.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No reports found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card key={report.id} className="overflow-hidden">
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0 pb-2">
                <div className="flex-1">
                  <CardTitle className="text-base">
                    {report.target_type.replace(/_/g, " ")}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">ID: {report.target_id}</p>
                </div>
                <div className="flex gap-1">
                  <Badge variant="secondary">{report.reason}</Badge>
                  <Badge
                    variant={
                      report.status === "pending"
                        ? "default"
                        : report.status === "actioned"
                          ? "outline"
                          : "secondary"
                    }
                  >
                    {report.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-sm">
                {report.details ? <p className="text-muted-foreground">{report.details}</p> : null}

                <div className="flex flex-wrap gap-1 text-xs text-muted-foreground">
                  {report.profiles?.username && <span>by @{report.profiles.username}</span>}
                  <span>•</span>
                  <span>{new Date(report.created_at).toLocaleDateString()}</span>
                  {report.priority > 0 && (
                    <>
                      <span>•</span>
                      <span>priority: {report.priority}</span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleHideAndWarn(report)}
                    disabled={actioningId === report.id}
                  >
                    Hide & Warn
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestrict(report, "24h")}
                    disabled={actioningId === report.id}
                  >
                    Restrict 24h
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestrict(report, "7d")}
                    disabled={actioningId === report.id}
                  >
                    Restrict 7d
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleBan(report)}
                    disabled={actioningId === report.id}
                  >
                    Ban
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDismiss(report.id)}
                    disabled={actioningId === report.id}
                  >
                    Dismiss
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
