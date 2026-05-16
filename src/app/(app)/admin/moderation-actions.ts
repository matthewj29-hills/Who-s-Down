/**
 * Admin Moderation Actions
 *
 * All actions:
 * - Verify admin status
 * - Log to moderation_log
 * - Return {success, error?}
 * - Never throw (client-safe)
 */

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Verify caller is admin, return supabase + user
 */
async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();

  if (!profile?.is_admin) redirect("/home");

  return { supabase, user };
}

/**
 * Log a moderation action
 */
async function logAction(
  supabase: SupabaseClient,
  action: string,
  targetType: string | null,
  targetId: string | null,
  targetUserId: string | null,
  moderatorId: string | null,
  notes: string | null
) {
  try {
    await supabase.from("moderation_log").insert({
      action,
      target_type: targetType,
      target_id: targetId,
      target_user_id: targetUserId,
      moderator_id: moderatorId,
      notes,
    });
  } catch (err) {
    console.error("[moderation-actions] Log error:", err);
  }
}

/**
 * Get paginated report queue, sorted by priority
 */
export async function getReportQueue(status?: string) {
  try {
    const { supabase } = await requireAdmin();

    const query = supabase
      .from("reports")
      .select(
        `id,target_type,target_id,target_user_id,reason,details,status,priority,created_at,reporter_id,
         profiles:reporter_id(id,username,avatar_url)`,
        { count: "exact" }
      )
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);

    if (status) {
      query.eq("status", status);
    } else {
      // Default: pending and reviewed (not actioned/dismissed)
      query.in("status", ["pending", "reviewed"]);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      success: true,
      data,
      count,
    };
  } catch (err) {
    console.error("[getReportQueue] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load reports",
      data: [],
      count: 0,
    };
  }
}

/**
 * Dismiss a report
 */
export async function dismissReport(reportId: string) {
  try {
    const { supabase, user } = await requireAdmin();

    const { error } = await supabase
      .from("reports")
      .update({
        status: "dismissed",
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reportId);

    if (error) throw error;

    await logAction(supabase, "dismiss_report", "report", reportId, null, user.id, null);

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[dismissReport] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to dismiss report",
    };
  }
}

/**
 * Hide content and issue warning strike
 */
export async function hideContentAndWarn(
  reportId: string,
  targetType: string,
  targetId: string,
  userId: string,
  notes?: string
) {
  try {
    const { supabase, user } = await requireAdmin();

    // Hide the content
    const contentUpdates: Record<string, Record<string, boolean>> = {
      feed_post: { is_hidden: true },
      feed_comment: { is_hidden: true },
      event: { is_hidden: true },
      event_comment: { is_hidden: true },
      lobby: { is_hidden: true, is_active: false },
      lobby_comment: { is_hidden: true },
    };

    const table = targetType.replace(/_comment$/, "_comments").replace(/_post$/, "_posts");
    const update = contentUpdates[targetType];

    if (update && table !== targetType) {
      await supabase.from(table).update(update).eq("id", targetId);
    }

    // Issue warning strike
    await supabase.from("user_strikes").insert({
      user_id: userId,
      reason: `Content removed: ${targetType}`,
      strike_type: "warning",
      issued_by: user.id,
    });

    // Mark report as actioned
    await supabase
      .from("reports")
      .update({
        status: "actioned",
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reportId);

    await logAction(
      supabase,
      "hide_and_warn",
      targetType,
      targetId,
      userId,
      user.id,
      notes || null
    );

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[hideContentAndWarn] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to hide content",
    };
  }
}

/**
 * Restrict user (24h or 7d)
 */
export async function restrictUser(
  userId: string,
  type: "24h" | "7d",
  notes?: string
) {
  try {
    const { supabase, user } = await requireAdmin();

    const daysToAdd = type === "24h" ? 1 : 7;
    const restrictUntil = new Date();
    restrictUntil.setDate(restrictUntil.getDate() + daysToAdd);

    // Update profile
    await supabase
      .from("profiles")
      .update({
        is_restricted: true,
        restrict_until: restrictUntil.toISOString(),
      })
      .eq("id", userId);

    // Create strike
    await supabase.from("user_strikes").insert({
      user_id: userId,
      reason: `Account restricted for ${type}`,
      strike_type: type === "24h" ? "restrict_24h" : "restrict_7d",
      issued_by: user.id,
      expires_at: restrictUntil.toISOString(),
    });

    await logAction(supabase, `restrict_${type}`, null, null, userId, user.id, notes || null);

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[restrictUser] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to restrict user",
    };
  }
}

/**
 * Ban user permanently
 */
export async function banUser(userId: string, reason: string) {
  try {
    const { supabase, user } = await requireAdmin();

    // Update profile
    await supabase
      .from("profiles")
      .update({
        is_restricted: true,
        restrict_until: null, // Permanent
        ban_reason: reason,
      })
      .eq("id", userId);

    // Create permanent ban strike
    await supabase.from("user_strikes").insert({
      user_id: userId,
      reason,
      strike_type: "ban",
      issued_by: user.id,
      expires_at: null, // Permanent
    });

    // Deactivate any existing active restrictions
    await supabase
      .from("user_strikes")
      .update({ is_active: false })
      .eq("user_id", userId)
      .neq("strike_type", "ban");

    await logAction(supabase, "ban_user", null, null, userId, user.id, reason);

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[banUser] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to ban user",
    };
  }
}

/**
 * Unban user
 */
export async function unbanUser(userId: string, reason?: string) {
  try {
    const { supabase, user } = await requireAdmin();

    // Update profile
    await supabase
      .from("profiles")
      .update({
        is_restricted: false,
        restrict_until: null,
        ban_reason: null,
      })
      .eq("id", userId);

    // Deactivate ban strike
    await supabase
      .from("user_strikes")
      .update({ is_active: false })
      .eq("user_id", userId)
      .eq("strike_type", "ban");

    await logAction(supabase, "unban_user", null, null, userId, user.id, reason || null);

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[unbanUser] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to unban user",
    };
  }
}

/**
 * Get user strikes
 */
export async function getUserStrikes(userId: string) {
  try {
    const { supabase } = await requireAdmin();

    const { data, error } = await supabase
      .from("user_strikes")
      .select("id,reason,strike_type,is_active,expires_at,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return { success: true, data };
  } catch (err) {
    console.error("[getUserStrikes] Error:", err);
    return { success: false, error: err instanceof Error ? err.message : "Failed to load strikes", data: [] };
  }
}

/**
 * Review appeal (approve or deny)
 */
export async function reviewAppeal(
  appealId: string,
  approved: boolean,
  notes?: string
) {
  try {
    const { supabase, user } = await requireAdmin();

    // Get appeal details
    const { data: appeal, error: appealError } = await supabase
      .from("appeals")
      .select("user_id,strike_id")
      .eq("id", appealId)
      .single();

    if (appealError) throw appealError;

    // Update appeal
    await supabase
      .from("appeals")
      .update({
        status: approved ? "approved" : "denied",
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", appealId);

    if (approved) {
      // Remove the strike
      await supabase
        .from("user_strikes")
        .update({ is_active: false })
        .eq("id", appeal.strike_id);

      // If all active strikes removed, unrestrict user
      const { data: activeStrikes } = await supabase
        .from("user_strikes")
        .select("id")
        .eq("user_id", appeal.user_id)
        .eq("is_active", true);

      if (activeStrikes && activeStrikes.length === 0) {
        await supabase
          .from("profiles")
          .update({
            is_restricted: false,
            restrict_until: null,
          })
          .eq("id", appeal.user_id);
      }
    }

    await logAction(
      supabase,
      `appeal_${approved ? "approved" : "denied"}`,
      "appeal",
      appealId,
      appeal.user_id,
      user.id,
      notes || null
    );

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("[reviewAppeal] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to review appeal",
    };
  }
}

/**
 * Get pending appeals
 */
export async function getAppeals(status?: string) {
  try {
    const { supabase } = await requireAdmin();

    const query = supabase
      .from("appeals")
      .select(
        `id,user_id,strike_id,message,status,created_at,
         profiles:user_id(id,username,avatar_url),
         user_strikes:strike_id(reason,strike_type,created_at)`,
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (status) {
      query.eq("status", status);
    } else {
      query.eq("status", "pending");
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return { success: true, data, count };
  } catch (err) {
    console.error("[getAppeals] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load appeals",
      data: [],
      count: 0,
    };
  }
}
