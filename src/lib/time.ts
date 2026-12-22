import type { Range } from "@/lib/ranges";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
/** The smallest step people can mark or start a meeting on. */
export const SLOT = 30 * MINUTE;

/** A calendar date with no time zone attached. Months run from 1 to 12. */
export type CivilDate = { year: number; month: number; day: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

// Building an Intl formatter is slow and every render needs many.
function formatter(
  zone: string,
  options: Intl.DateTimeFormatOptions,
  locale?: string,
) {
  const key = JSON.stringify([zone, options, locale]);
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
    formatters.set(key, cached);
  }
  return cached;
}

/** The wall clock in `zone`, written as if it were a UTC timestamp. */
export function wallClock(instant: number, zone: string): number {
  const parts = formatter(
    zone,
    {
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    },
    "en-US",
  ).formatToParts(instant);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
  );
}

export function civilDateOf(instant: number, zone: string): CivilDate {
  return toCivilDate(wallClock(instant, zone));
}

export function addDays(date: CivilDate, days: number) {
  return toCivilDate(toUtc(date) + days * 24 * HOUR);
}

export function daysBetween(from: CivilDate, to: CivilDate): number {
  return (toUtc(to) - toUtc(from)) / (24 * HOUR);
}

export function isWeekend(date: CivilDate): boolean {
  const weekday = new Date(toUtc(date)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/** The instant a clock in `zone` reads `hour` on `date`. */
export function instantOf(date: CivilDate, hour: number, zone: string): number {
  const target = toUtc(date) + hour * HOUR;
  const offsetAt = (instant: number) => wallClock(instant, zone) - instant;

  // The first guess can land on the wrong side of a clock change; the second can't.
  const guess = target - offsetAt(target);
  return target - offsetAt(guess);
}

/** From one hour to another on `date`, by a clock in `zone`. */
export function hoursOn(
  date: CivilDate,
  from: number,
  to: number,
  zone: string,
): Range {
  return { start: instantOf(date, from, zone), end: instantOf(date, to, zone) };
}

/** The same time on the clock in `zone`, a number of days later. */
export function sameTimeAfter(instant: number, days: number, zone: string) {
  const date = civilDateOf(instant, zone);
  const hour = (wallClock(instant, zone) - toUtc(date)) / HOUR;
  return instantOf(addDays(date, days), hour, zone);
}

/** Midnight to midnight, which is 23 or 25 hours long when the clocks change. */
export function dayRange(date: CivilDate, zone: string): Range {
  return hoursOn(date, 0, 24, zone);
}

export function formatTime(instant: number, zone: string) {
  return formatter(zone, { hour: "numeric", minute: "2-digit" }).format(instant);
}

export function formatHour(instant: number, zone: string) {
  return formatter(zone, { hour: "numeric" }).format(instant);
}

export function formatWeekday(instant: number, zone: string) {
  return formatter(zone, { weekday: "short" }).format(instant);
}

export function formatDayNumber(instant: number, zone: string) {
  return formatter(zone, { day: "numeric" }).format(instant);
}

export function formatDate(instant: number, zone: string) {
  return formatter(zone, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(instant);
}

export function formatSpan({ start, end }: Range, zone: string) {
  return formatter(zone, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).formatRange(start, end);
}

/** Just the clock times, without repeating "am" or "pm" when they match. */
export function formatHours({ start, end }: Range, zone: string) {
  const isSameDay = daysBetween(civilDateOf(start, zone), civilDateOf(end, zone)) === 0;
  // Across midnight, formatRange would spell out both dates.
  return isSameDay
    ? formatter(zone, { hour: "numeric", minute: "2-digit" }).formatRange(start, end)
    : `${formatTime(start, zone)} – ${formatTime(end, zone)}`;
}

/** The month a span falls in, or both months when it crosses into the next. */
export function formatMonths({ start, end }: Range, zone: string) {
  const last = end - 1;
  const isOneMonth =
    civilDateOf(start, zone).month === civilDateOf(last, zone).month;
  // Two full names are too long for the space, so a pair is shortened.
  return formatter(zone, { month: isOneMonth ? "long" : "short" }).formatRange(
    start,
    last,
  );
}

export function formatOffset(instant: number, zone: string) {
  const parts = formatter(
    zone,
    { timeZoneName: "shortOffset" },
    "en-US",
  ).formatToParts(instant);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? "";
}

/** Midnight on `date`, written as if it were a UTC timestamp. */
function toUtc({ year, month, day }: CivilDate): number {
  return Date.UTC(year, month - 1, day);
}

function toCivilDate(utc: number): CivilDate {
  const date = new Date(utc);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}
