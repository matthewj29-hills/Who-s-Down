/**
 * Central notification dispatcher
 * Handles routing notifications to enabled channels (email, push)
 * Logs all attempts to notification_log for audit trail
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./email";
import { sendPushNotification } from "./push";
import * as templates from "./templates";

export type NotificationEventType =
  | "friend_request_received"
  | "friend_request_accepted"
  | "event_invite_received"
  | "lobby_invite_received"
  | "event_starting_soon"
  | "lobby_starting_soon"
  | "comment_on_your_post"
  | "comment_on_your_event";

export interface NotificationPayload {
  actorName?: string;
  resourceTitle?: string;
  resourceId?: string;
  resourceUrl: string;
  message?: string;
}

interface NotificationPreferences {
  email_enabled: boolean;
  push_enabled: boolean;
  [key: string]: boolean;
}

interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * Dispatch a notification to a user via enabled channels
 * Runs email and push in parallel, logs results
 * NEVER throws — all errors caught and logged
 */
export async function dispatchNotification(
  supabase: SupabaseClient,
  userId: string,
  eventType: NotificationEventType,
  payload: NotificationPayload
): Promise<void> {
  try {
    // Fetch user's email and notification preferences
    const [{ data: profile }, { data: preferences }] = await Promise.all([
      supabase.from("profiles").select("email").eq("id", userId).single(),
      supabase.from("notification_preferences").select("*").eq("user_id", userId).single(),
    ]);

    if (!profile?.email) {
      await logNotification(supabase, userId, eventType, "email", "skipped", "No email on file");
      return;
    }

    // If preferences don't exist, create defaults
    let prefs = preferences;
    if (!prefs) {
      await supabase.rpc("upsert_notification_preferences", { p_user_id: userId });
      const { data: newPrefs } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId)
        .single();
      prefs = newPrefs;
    }

    if (!prefs) {
      console.error(`Failed to create notification preferences for ${userId}`);
      return;
    }

    // Get template info and build message
    const template = getTemplate(eventType, payload);
    if (!template) {
      await logNotification(supabase, userId, eventType, "email", "skipped", "No template found");
      return;
    }

    // Check if channels are enabled globally and for this event type
    const emailEnabled =
      prefs.email_enabled && prefs[`${eventType}_email`];
    const pushEnabled =
      prefs.push_enabled && prefs[`${eventType}_push`];

    // Run email and push in parallel
    const promises: Promise<void>[] = [];

    if (emailEnabled) {
      promises.push(
        sendEmail(profile.email, template.subject, template.html)
          .then((result) => {
            const status = result.success ? "sent" : "failed";
            return logNotification(supabase, userId, eventType, "email", status, result.error);
          })
          .catch((error) => {
            console.error("Email send error:", error);
            return logNotification(supabase, userId, eventType, "email", "failed", String(error));
          })
      );
    } else {
      promises.push(logNotification(supabase, userId, eventType, "email", "skipped", "Disabled"));
    }

    if (pushEnabled) {
      // Fetch user's push subscriptions
      promises.push(
        supabase
          .from("push_subscriptions")
          .select("endpoint, p256dh, auth")
          .eq("user_id", userId)
          .then(async ({ data: subscriptions, error }) => {
            if (error) {
              console.error("Error fetching push subscriptions:", error);
              return logNotification(
                supabase,
                userId,
                eventType,
                "push",
                "failed",
                String(error)
              );
            }

            if (!subscriptions || subscriptions.length === 0) {
              return logNotification(supabase, userId, eventType, "push", "skipped", "No subscriptions");
            }

            // Send to all subscriptions
            const pushPayloads = subscriptions.map((sub) => {
              const subscription: PushSubscription = {
                endpoint: sub.endpoint,
                keys: {
                  p256dh: sub.p256dh,
                  auth: sub.auth,
                },
              };
              return sendPushNotification(subscription, {
                title: template.subject,
                body: template.subject.slice(0, 100),
                url: payload.resourceUrl,
              })
                .then((result) => {
                  const status = result.success ? "sent" : "failed";
                  return logNotification(supabase, userId, eventType, "push", status, result.error);
                })
                .catch((error) => {
                  console.error("Push send error:", error);
                  return logNotification(supabase, userId, eventType, "push", "failed", String(error));
                });
            });

            await Promise.all(pushPayloads);
          })
          .catch((error) => {
            console.error("Error processing push notifications:", error);
            return logNotification(supabase, userId, eventType, "push", "failed", String(error));
          })
      );
    } else {
      promises.push(logNotification(supabase, userId, eventType, "push", "skipped", "Disabled"));
    }

    await Promise.all(promises);
  } catch (error) {
    console.error("Dispatcher error:", error);
    // Best effort: try to log the failure
    await logNotification(supabase, userId, eventType, "email", "failed", String(error)).catch(
      () => {}
    );
  }
}

/**
 * Get email template for an event type
 */
function getTemplate(eventType: NotificationEventType, payload: NotificationPayload) {
  const actor = payload.actorName || "Someone";
  const title = payload.resourceTitle || "An event";
  const id = payload.resourceId || "";

  switch (eventType) {
    case "friend_request_received":
      return templates.friendRequestTemplate(actor);
    case "friend_request_accepted":
      return templates.friendRequestAcceptedTemplate(actor);
    case "event_invite_received":
      return templates.eventInviteTemplate(title, id);
    case "lobby_invite_received":
      return templates.lobbyInviteTemplate(title, id);
    case "event_starting_soon":
      return templates.eventStartingSoonTemplate(title, id);
    case "lobby_starting_soon":
      return templates.lobbyStartingSoonTemplate(title);
    case "comment_on_your_post":
      return templates.commentOnYourPostTemplate(actor, id);
    case "comment_on_your_event":
      return templates.commentOnYourEventTemplate(actor, id);
    default:
      return null;
  }
}

/**
 * Log notification attempt to audit trail
 */
async function logNotification(
  supabase: SupabaseClient,
  userId: string,
  eventType: NotificationEventType,
  channel: "email" | "push",
  status: "sent" | "failed" | "skipped",
  error?: string
): Promise<void> {
  try {
    await supabase.from("notification_log").insert({
      user_id: userId,
      event_type: eventType,
      channel,
      status,
      error: error || null,
    });
  } catch (err) {
    console.error("Failed to log notification:", err);
  }
}
