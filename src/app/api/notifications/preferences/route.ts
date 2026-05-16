/**
 * GET /api/notifications/preferences - Fetch user's notification preferences
 * PUT /api/notifications/preferences - Update user's notification preferences
 * Requires: Authentication
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Try to fetch existing preferences
    let { data: preferences, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single();

    // If not found, create default preferences
    if (error && error.code === "PGRST116") {
      // Not found error
      await supabase.rpc("upsert_notification_preferences", { p_user_id: user.id });

      // Fetch the newly created preferences
      const result = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (result.error) {
        console.error("Failed to create preferences:", result.error);
        return NextResponse.json(
          { error: "Failed to create notification preferences" },
          { status: 500 }
        );
      }

      preferences = result.data;
    } else if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: "Failed to fetch preferences" }, { status: 500 });
    }

    return NextResponse.json(preferences);
  } catch (error) {
    console.error("GET preferences error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Ensure user_id matches authenticated user
    const data = { ...body, user_id: user.id };

    const { error } = await supabase
      .from("notification_preferences")
      .upsert(data, { onConflict: "user_id" });

    if (error) {
      console.error("Supabase update error:", error);
      return NextResponse.json({ error: "Failed to update preferences" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT preferences error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
