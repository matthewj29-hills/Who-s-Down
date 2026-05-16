/**
 * Trigger functions for notifications
 * Call these from server actions when events occur
 * Each function invokes dispatchNotification with appropriate event type and payload
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { dispatchNotification } from "./dispatch";

/**
 * Notify user that they received a friend request
 */
export async function notifyFriendRequest(
  supabase: SupabaseClient,
  toUserId: string,
  fromUserName: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "friend_request_received", {
    actorName: fromUserName,
    resourceUrl: "/friends",
  });
}

/**
 * Notify user that their friend request was accepted
 */
export async function notifyFriendAccepted(
  supabase: SupabaseClient,
  toUserId: string,
  acceptorName: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "friend_request_accepted", {
    actorName: acceptorName,
    resourceUrl: "/friends",
  });
}

/**
 * Notify user they were invited to an event
 */
export async function notifyEventInvite(
  supabase: SupabaseClient,
  toUserId: string,
  eventTitle: string,
  eventId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "event_invite_received", {
    resourceTitle: eventTitle,
    resourceId: eventId,
    resourceUrl: `/events/${eventId}`,
  });
}

/**
 * Notify user they were invited to a lobby
 */
export async function notifyLobbyInvite(
  supabase: SupabaseClient,
  toUserId: string,
  lobbyTitle: string,
  lobbyId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "lobby_invite_received", {
    resourceTitle: lobbyTitle,
    resourceId: lobbyId,
    resourceUrl: "/live",
  });
}

/**
 * Notify user their event is starting soon (called 10 min before start time)
 */
export async function notifyEventStartingSoon(
  supabase: SupabaseClient,
  toUserId: string,
  eventTitle: string,
  eventId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "event_starting_soon", {
    resourceTitle: eventTitle,
    resourceId: eventId,
    resourceUrl: `/events/${eventId}`,
  });
}

/**
 * Notify user their lobby is starting soon (called 10 min before start time)
 */
export async function notifyLobbyStartingSoon(
  supabase: SupabaseClient,
  toUserId: string,
  lobbyTitle: string,
  lobbyId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "lobby_starting_soon", {
    resourceTitle: lobbyTitle,
    resourceId: lobbyId,
    resourceUrl: "/live",
  });
}

/**
 * Notify user someone commented on their feed post
 */
export async function notifyPostComment(
  supabase: SupabaseClient,
  toUserId: string,
  commenterName: string,
  postId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "comment_on_your_post", {
    actorName: commenterName,
    resourceId: postId,
    resourceUrl: "/feed",
  });
}

/**
 * Notify user someone commented on their event
 */
export async function notifyEventComment(
  supabase: SupabaseClient,
  toUserId: string,
  commenterName: string,
  eventId: string
): Promise<void> {
  await dispatchNotification(supabase, toUserId, "comment_on_your_event", {
    actorName: commenterName,
    resourceId: eventId,
    resourceUrl: `/events/${eventId}`,
  });
}
