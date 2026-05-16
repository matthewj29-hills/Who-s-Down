"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { restrictUser, banUser, unbanUser, getUserStrikes } from "../moderation-actions";
import type { Database } from "@/lib/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Strike = Database["public"]["Tables"]["user_strikes"]["Row"];

export default function UserManagementTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [strikes, setStrikes] = useState<Strike[]>([]);
  const [loadingStrikes, setLoadingStrikes] = useState(false);

  async function handleSearch() {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    const supabase = createClient();

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .or(`username.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`)
      .limit(20);

    setSearching(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    setSearchResults(data || []);
  }

  async function selectUser(profile: Profile) {
    setSelectedUser(profile);
    setLoadingStrikes(true);

    const result = await getUserStrikes(profile.id);

    setLoadingStrikes(false);

    if (result.success) {
      setStrikes(result.data || []);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleRestrict(userId: string, type: "24h" | "7d") {
    const result = await restrictUser(userId, type, "Admin action from user management");
    if (result.success) {
      toast({ title: `User restricted for ${type}` });
      if (selectedUser) selectUser(selectedUser);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleBan(userId: string) {
    const result = await banUser(userId, "Banned from user management");
    if (result.success) {
      toast({ title: "User banned" });
      if (selectedUser) selectUser(selectedUser);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleUnban(userId: string) {
    const result = await unbanUser(userId, "Unbanned from user management");
    if (result.success) {
      toast({ title: "User unbanned" });
      if (selectedUser) selectUser(selectedUser);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Search Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex gap-2">
            <Input
              placeholder="Username or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={searching}>
              {searching ? "Searching..." : "Search"}
            </Button>
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {searchResults.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => selectUser(profile)}
                  className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                    selectedUser?.id === profile.id
                      ? "border-accent bg-accent/10"
                      : "border-input hover:bg-muted"
                  }`}
                >
                  <div className="font-medium">@{profile.username}</div>
                  <div className="text-xs text-muted-foreground">{profile.email}</div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedUser && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-base">@{selectedUser.username}</CardTitle>
                <p className="text-xs text-muted-foreground">{selectedUser.email}</p>
              </div>
              <div className="flex gap-1">
                {selectedUser.is_restricted && (
                  <Badge variant="destructive">Restricted</Badge>
                )}
                {selectedUser.is_admin && <Badge variant="secondary">Admin</Badge>}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <div className="mb-2 text-sm font-medium">Actions</div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => handleRestrict(selectedUser.id, "24h")}
                >
                  Restrict 24h
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleRestrict(selectedUser.id, "7d")}
                >
                  Restrict 7d
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleBan(selectedUser.id)}
                >
                  Ban
                </Button>
                {selectedUser.is_restricted && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleUnban(selectedUser.id)}
                  >
                    Unban/Unrestrict
                  </Button>
                )}
              </div>
            </div>

            {selectedUser.ban_reason && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                <div className="text-xs font-medium text-destructive">Ban Reason</div>
                <p className="text-sm">{selectedUser.ban_reason}</p>
              </div>
            )}

            <div>
              <div className="mb-2 text-sm font-medium">
                Strikes ({loadingStrikes ? "loading..." : strikes.length})
              </div>
              {strikes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No strikes</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {strikes.map((strike) => (
                    <div
                      key={strike.id}
                      className="rounded border border-input bg-muted p-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{strike.strike_type}</Badge>
                        {!strike.is_active && (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                      <p className="mt-1">{strike.reason}</p>
                      <p className="text-muted-foreground">
                        {new Date(strike.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
