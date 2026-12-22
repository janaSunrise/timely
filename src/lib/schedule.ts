import type { Meeting, Person, Plan } from "@/lib/plan";
import {
  addRange,
  clipRanges,
  covers,
  intersectAll,
  overlaps,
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

/** What a meeting has to fit around. */
type Request = Pick<Plan, "people" | "duration" | "meetings">;

/** Whether a whole meeting fits in shared time on `day`, from now on. */
export function hasMeetingTime(
  shared: Range[],
  request: Request,
  day: Range,
  now: number,
): boolean {
  return openSlots(request, day, now).some((slot) => covers(shared, slot));
}

/**
 * The first start that suits the most people. If it suits nobody, that's noon,
 * or the first slot left if noon has gone or is taken.
 */
export function suggestStart(
  request: Request,
  day: Range,
  now: number,
): number {
  const { people } = request;
  const slots = openSlots(request, day, now);
  const noon = day.start + 12 * HOUR;
  const isNoonOpen = slots.some(({ start }) => start === noon);
  const fallback = isNoonOpen ? noon : (slots[0]?.start ?? noon);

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

/** The planned meeting that `meeting` would overlap, if there is one. */
export function findClash(meetings: Meeting[], meeting: Range) {
  return meetings.find((planned) => overlaps(planned, meeting));
}

/** One sentence on who a meeting suits. */
export function describeFit(
  { people, meetings }: Request,
  meeting: Range,
  now: number,
) {
  if (meeting.start < now) return "This time has passed.";
  const clash = findClash(meetings, meeting);
  if (clash) return `Clashes with ${clash.title}, already planned.`;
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

/** Every start left on `day` that isn't over a meeting already planned. */
function openSlots(
  { duration, meetings }: Request,
  day: Range,
  now: number,
): Range[] {
  const slots: Range[] = [];
  for (let start = day.start; start + duration <= day.end; start += SLOT) {
    const slot = { start, end: start + duration };
    if (start >= now && !findClash(meetings, slot)) slots.push(slot);
  }
  return slots;
}
