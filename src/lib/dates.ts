import {
  format,
  formatDistanceToNow,
  isToday,
  isTomorrow,
  parseISO,
  startOfDay,
  endOfDay,
  addHours,
} from "date-fns";

/** Combine calendar date + time for display (interpreted in the user's local timezone). */
export function formatEventDateTime(
  eventDate: string,
  startTime: string,
  endTime: string | null,
  _tz: string
) {
  const d = parseISO(`${eventDate}T${startTime}`);
  const ze = endTime ? parseISO(`${eventDate}T${endTime}`) : null;
  return {
    short: format(d, "EEE MMM d · h:mm a"),
    range: ze ? `${format(d, "h:mm a")} – ${format(ze, "h:mm a")}` : format(d, "h:mm a"),
  };
}

export function lobbyUrgencyLabel(startsAt: string, endAt: string) {
  const start = parseISO(startsAt);
  const end = parseISO(endAt);
  const now = new Date();
  if (now > end) return { label: "Ended", variant: "secondary" as const };
  if (now >= start) return { label: "Happening now", variant: "live" as const };
  const mins = Math.round((start.getTime() - now.getTime()) / 60000);
  if (mins <= 60) return { label: `Starting in ${mins} min`, variant: "warning" as const };
  if (isToday(start)) return { label: `Today · ${format(start, "h:mm a")}`, variant: "outline" as const };
  if (isTomorrow(start)) return { label: `Tomorrow · ${format(start, "h:mm a")}`, variant: "outline" as const };
  return { label: formatDistanceToNow(start, { addSuffix: true }), variant: "outline" as const };
}

export function lobbyTimeFilterBounds(filter: string) {
  const now = new Date();
  if (filter === "now") {
    return { from: now.toISOString(), to: addHours(now, 2).toISOString() };
  }
  if (filter === "today") {
    return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (filter === "tonight") {
    const start = new Date(now);
    start.setHours(17, 0, 0, 0);
    const end = endOfDay(now);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  return null;
}
