import type { Person } from "@/lib/plan";
import {
  addRange,
  clipRanges,
  covers,
  intersectAll,
  type Range,
} from "@/lib/ranges";
import {
  addDays,
  civilDateOf,
  daysBetween,
  HOUR,
  hoursOn,
  isWeekend,
  sameTimeAfter,
  SLOT,
} from "@/lib/time";

const WORKDAY = { from: 9, to: 17 };

/** When everyone is free. One person alone shares no time. */
export function sharedTime(people: Person[]): Range[] {
  if (people.length < 2) return [];
  return intersectAll(people.map((person) => person.free));
}

/** Whether a whole meeting fits in shared time on `day`, from now on. */
export function hasMeetingTime(
  shared: Range[],
  day: Range,
  duration: number,
  now: number,
): boolean {
  return upcomingSlots(day, duration, now).some((slot) => covers(shared, slot));
}

/**
 * The first start that suits the most people. If it suits nobody, that's noon,
 * or the next slot once noon has gone.
 */
export function suggestStart(
  people: Person[],
  day: Range,
  duration: number,
  now: number,
): number {
  const slots = upcomingSlots(day, duration, now);
  const noon = day.start + 12 * HOUR;
  const fallback = noon < now && slots.length > 0 ? slots[0].start : noon;

  let best = { start: fallback, freeCount: 0 };
  for (const slot of slots) {
    const freeCount = people.length - findAbsent(people, slot).length;
    if (freeCount > best.freeCount) best = { start: slot.start, freeCount };
  }
  return best.start;
}

/** The people who aren't free for all of `meeting`. */
export function findAbsent(people: Person[], meeting: Range): Person[] {
  return people.filter((person) => !covers(person.free, meeting));
}

/** One sentence on who a meeting suits. */
export function describeFit(people: Person[], meeting: Range, now: number) {
  if (meeting.start < now) return "This time has passed.";
  if (people.length === 1) return "Add someone to compare times.";

  const absent = findAbsent(people, meeting);
  if (absent.length === 0) return "Everyone is free.";
  if (absent.length === people.length) return "Nobody is free.";

  const names = absent.map(({ name }) => (name === "You" ? "you" : name));
  return `Doesn’t work for ${new Intl.ListFormat("en").format(names)}.`;
}

/** Adds 9 to 5 on every weekday in `period`, on the person's own calendar. */
export function addWorkdays(person: Person, period: Range): Range[] {
  const first = civilDateOf(period.start, person.zone);
  const last = civilDateOf(period.end - 1, person.zone);

  const hours = Array.from({ length: daysBetween(first, last) + 1 }, (_, day) =>
    addDays(first, day),
  )
    .filter((date) => !isWeekend(date))
    .map((date) => hoursOn(date, WORKDAY.from, WORKDAY.to, person.zone));

  return clipRanges(hours, period).reduce(addRange, person.free);
}

/** The free time from the week before `week`, moved into it. */
export function lastWeekAgain(person: Person, week: Range): Range[] {
  const aWeekLater = (instant: number) => sameTimeAfter(instant, 7, person.zone);
  const lastWeek = {
    start: sameTimeAfter(week.start, -7, person.zone),
    end: week.start,
  };
  return clipRanges(person.free, lastWeek).map(({ start, end }) => ({
    start: aWeekLater(start),
    end: aWeekLater(end),
  }));
}

function upcomingSlots(day: Range, duration: number, now: number): Range[] {
  const slots: Range[] = [];
  for (let start = day.start; start + duration <= day.end; start += SLOT) {
    if (start >= now) slots.push({ start, end: start + duration });
  }
  return slots;
}
