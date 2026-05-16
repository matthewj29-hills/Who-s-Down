import { fromZonedTime } from "date-fns-tz";

type EventLike = {
  event_date: string;
  start_time: string;
  end_time?: string | null;
  timezone?: string | null;
};

function wallEndTime(startTime: string, endTime: string | null | undefined): string {
  const raw = (endTime && String(endTime).trim() ? endTime : startTime) || "23:59:59";
  const s = String(raw).slice(0, 8);
  if (s.length >= 5) return s.slice(0, 5);
  return "23:59";
}

/**
 * Instant when the event is considered over (end time, or start time if no end), in event timezone.
 */
export function eventEndInstant(e: EventLike): Date {
  const tz = e.timezone && e.timezone.trim() ? e.timezone : "America/New_York";
  const t = wallEndTime(e.start_time, e.end_time);
  const local = `${e.event_date}T${t}:00`;
  return fromZonedTime(local, tz);
}

export function isEventPast(e: EventLike, now: Date = new Date()): boolean {
  return now.getTime() > eventEndInstant(e).getTime();
}

export function isEventUpcoming(e: EventLike, now: Date = new Date()): boolean {
  return !isEventPast(e, now);
}

export function filterEventsByHorizon<T extends EventLike>(rows: T[], horizon: "upcoming" | "past"): T[] {
  return rows.filter((e) => (horizon === "past" ? isEventPast(e) : isEventUpcoming(e)));
}
