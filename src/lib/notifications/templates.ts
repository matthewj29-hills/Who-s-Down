/**
 * Email template generators for all notification types
 * Returns clean, minimal HTML that works in all email clients
 */

import { APP_CONFIG } from "@/lib/config";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://whos-down.com";

interface TemplateResult {
  subject: string;
  html: string;
}

function baseTemplate(title: string, content: string, ctaText: string, ctaUrl: string): string {
  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { margin-bottom: 24px; }
      .header h1 { margin: 0; font-size: 20px; color: #1a1a1a; }
      .content { margin: 20px 0; padding: 16px; background: #f5f5f5; border-radius: 6px; }
      .cta { margin: 24px 0; }
      .button {
        display: inline-block;
        padding: 12px 24px;
        background: hsl(172, 72%, 38%);
        color: white;
        text-decoration: none;
        border-radius: 6px;
        font-weight: 500;
      }
      .button:hover { background: hsl(172, 72%, 33%); }
      .footer { margin-top: 32px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #999; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>${APP_CONFIG.APP_NAME}</h1>
      </div>
      <div class="content">
        ${content}
      </div>
      <div class="cta">
        <a href="${ctaUrl}" class="button">${ctaText}</a>
      </div>
      <div class="footer">
        <p>You're receiving this because you enabled notifications on ${APP_CONFIG.APP_NAME}. You can change your notification settings in your profile.</p>
      </div>
    </div>
  </body>
</html>
  `;
}

export function friendRequestTemplate(fromName: string): TemplateResult {
  return {
    subject: `${fromName} sent you a friend request`,
    html: baseTemplate(
      "New Friend Request",
      `<p><strong>${fromName}</strong> wants to connect with you on ${APP_CONFIG.APP_NAME}!</p>`,
      "View Request",
      `${APP_URL}/friends`
    ),
  };
}

export function friendRequestAcceptedTemplate(acceptorName: string): TemplateResult {
  return {
    subject: `${acceptorName} accepted your friend request`,
    html: baseTemplate(
      "Friend Request Accepted",
      `<p><strong>${acceptorName}</strong> accepted your friend request!</p>`,
      "View Profile",
      `${APP_URL}/friends`
    ),
  };
}

export function eventInviteTemplate(eventTitle: string, eventId: string): TemplateResult {
  return {
    subject: `You're invited to ${eventTitle}`,
    html: baseTemplate(
      "Event Invitation",
      `<p>You've been invited to <strong>${eventTitle}</strong>.</p>`,
      "View Event",
      `${APP_URL}/events/${eventId}`
    ),
  };
}

export function lobbyInviteTemplate(lobbyTitle: string, lobbyId: string): TemplateResult {
  return {
    subject: `Join ${lobbyTitle} now!`,
    html: baseTemplate(
      "Lobby Invitation",
      `<p>You're invited to join <strong>${lobbyTitle}</strong> on ${APP_CONFIG.APP_NAME}.</p>`,
      "View Lobby",
      `${APP_URL}/live`
    ),
  };
}

export function eventStartingSoonTemplate(eventTitle: string, eventId: string): TemplateResult {
  return {
    subject: `${eventTitle} starts in 10 minutes!`,
    html: baseTemplate(
      "Event Starting Soon",
      `<p><strong>${eventTitle}</strong> is starting in 10 minutes!</p>`,
      "View Event",
      `${APP_URL}/events/${eventId}`
    ),
  };
}

export function lobbyStartingSoonTemplate(lobbyTitle: string): TemplateResult {
  return {
    subject: `${lobbyTitle} starts in 10 minutes!`,
    html: baseTemplate(
      "Lobby Starting Soon",
      `<p><strong>${lobbyTitle}</strong> is starting in 10 minutes!</p>`,
      "View Live",
      `${APP_URL}/live`
    ),
  };
}

export function commentOnYourPostTemplate(commenterName: string, postId: string): TemplateResult {
  return {
    subject: `${commenterName} commented on your post`,
    html: baseTemplate(
      "New Comment",
      `<p><strong>${commenterName}</strong> commented on your post in the campus feed.</p>`,
      "View Comment",
      `${APP_URL}/feed`
    ),
  };
}

export function commentOnYourEventTemplate(commenterName: string, eventId: string): TemplateResult {
  return {
    subject: `${commenterName} commented on your event`,
    html: baseTemplate(
      "New Event Comment",
      `<p><strong>${commenterName}</strong> left a comment on your event.</p>`,
      "View Comment",
      `${APP_URL}/events/${eventId}`
    ),
  };
}
