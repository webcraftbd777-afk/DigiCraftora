import { addDays, hhmm, isValidDateString, todayInTz, toMinutes, weekdayOf, zonedToUtc } from "./time";

export type Settings = {
  timezone: string;
  slotMinutes: number;
  bufferMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
};
export type Hours = { weekday: number; isOpen: boolean; opening: string; closing: string };
export type Interval = { start: Date; end: Date };
export type Slot = { startTime: string; endTime: string; startAt: string; endAt: string };

/**
 * Single source of truth for which slots exist. Used both to offer slots to the
 * customer and to validate a submitted booking on the server.
 */
export function computeSlots(args: {
  date: string;
  settings: Settings;
  hours: Hours[];
  occupied: Interval[];
  blocked: Interval[];
  now?: Date;
}): Slot[] {
  const { date, settings, hours, occupied, blocked } = args;
  const now = args.now ?? new Date();
  if (!isValidDateString(date)) return [];

  const today = todayInTz(settings.timezone, now);
  if (date < today) return [];
  if (date > addDays(today, settings.maxAdvanceDays)) return [];

  const day = hours.find((h) => h.weekday === weekdayOf(date));
  if (!day || !day.isOpen) return [];

  const open = toMinutes(day.opening.slice(0, 5));
  const close = toMinutes(day.closing.slice(0, 5));
  const step = settings.slotMinutes + settings.bufferMinutes;
  const earliest = now.getTime() + settings.minNoticeHours * 3600_000;
  const bufMs = settings.bufferMinutes * 60_000;
  const slots: Slot[] = [];

  for (let t = open; t + settings.slotMinutes <= close; t += step) {
    const startTime = hhmm(t);
    const endTime = hhmm(t + settings.slotMinutes);
    const start = zonedToUtc(date, startTime, settings.timezone);
    const end = zonedToUtc(date, endTime, settings.timezone);
    if (start.getTime() < earliest) continue;
    const hitsBlocked = blocked.some((b) => start < b.end && end > b.start);
    const hitsBooked = occupied.some(
      (o) => start.getTime() < o.end.getTime() + bufMs && end.getTime() + bufMs > o.start.getTime(),
    );
    if (hitsBlocked || hitsBooked) continue;
    slots.push({ startTime, endTime, startAt: start.toISOString(), endAt: end.toISOString() });
  }
  return slots;
}
