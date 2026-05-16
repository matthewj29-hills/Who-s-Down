/**
 * TypeScript types for notification system
 */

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

export interface PushSubscriptionObject {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

export interface EmailTemplate {
  subject: string;
  html: string;
}
