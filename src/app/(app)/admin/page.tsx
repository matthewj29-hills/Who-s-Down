/**
 * Admin Dashboard — Tabbed moderation interface
 *
 * Tabs:
 * 1. Reports Queue — User-submitted reports, prioritized
 * 2. User Management — Search users, view strikes, actions
 * 3. Appeals — User appeals of strikes
 * 4. Banned Phrases — Manage blocked phrases
 * 5. Settings — (reserved for future config)
 */

import { redirect } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/server";
import ReportsTab from "./tabs/reports-tab";
import UserManagementTab from "./tabs/user-management-tab";
import AppealsTab from "./tabs/appeals-tab";
import PhrasesTab from "./tabs/phrases-tab";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();

  if (!profile?.is_admin) redirect("/home");

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold">Moderation Dashboard</h1>
        <p className="text-muted-foreground">Manage reports, users, appeals, and moderation policies.</p>
      </div>

      <Tabs defaultValue="reports" className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-5">
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="appeals">Appeals</TabsTrigger>
          <TabsTrigger value="phrases">Phrases</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <ReportsTab />
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <UserManagementTab />
        </TabsContent>

        <TabsContent value="appeals" className="space-y-4">
          <AppealsTab />
        </TabsContent>

        <TabsContent value="phrases" className="space-y-4">
          <PhrasesTab />
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            Settings coming soon.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
