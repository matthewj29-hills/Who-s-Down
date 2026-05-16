/**
 * Central branding & product copy. Edit this file to re-theme the app.
 * Theme HSL values are consumed in globals.css via CSS variables.
 */
export const APP_CONFIG = {
  APP_NAME: "Who's Down",
  /**
   * Neutral line under the logo (landing, app shell, home). Actual schools/domains
   * live in `institutions.ts` — add campuses there as you onboard them.
   */
  PRODUCT_SUBTITLE: "Verified campus communities",
  /** Shown on auth page and empty states */
  TAGLINE: "Events, spontaneous hangs, and campus energy — in one place.",

  EVENTS_LABEL: "Events",
  LIVE_LABEL: "Who's Down",
  FEED_LABEL: "Campus Feed",

  /** HSL components without `hsl()` — used in globals.css */
  BRAND_COLORS: {
    primary: "234 45% 18%",
    primaryForeground: "210 40% 98%",
    accent: "172 72% 38%",
    accentForeground: "168 100% 97%",
    mutedBrand: "168 35% 92%",
  },

  DEFAULT_EVENT_CATEGORIES: [
    "Sports",
    "Clubs",
    "Study",
    "Social",
    "Parties",
    "Games",
    "Arts",
    "Career",
    "Volunteer",
    "Other",
  ] as const,

  DEFAULT_LOBBY_CATEGORIES: [
    "Sports",
    "Study",
    "Games",
    "Clubs",
    "Social",
    "Fitness",
    "Food",
    "Music",
    "Other",
  ] as const,

  DEFAULT_FEED_CATEGORIES: [
    "General",
    "Memes",
    "Lost & Found",
    "Announcements",
    "Clubs",
    "Discussion",
    "Events",
    "Humor",
    "Other",
  ] as const,

  REPORT_REASONS: [
    { value: "spam", label: "Spam" },
    { value: "harassment", label: "Harassment" },
    { value: "inappropriate", label: "Inappropriate" },
    { value: "illegal", label: "Illegal content" },
    { value: "misleading", label: "Misleading" },
    { value: "other", label: "Other" },
  ] as const,
} as const;

export type EventCategory = (typeof APP_CONFIG.DEFAULT_EVENT_CATEGORIES)[number];
export type LobbyCategory = (typeof APP_CONFIG.DEFAULT_LOBBY_CATEGORIES)[number];
export type FeedCategory = (typeof APP_CONFIG.DEFAULT_FEED_CATEGORIES)[number];
