import { useMemo, useState } from "react";

import type { Person, Plan } from "@/lib/plan";
import { contains, type Range } from "@/lib/ranges";
import { hasMeetingTime, sharedTime, suggestStart } from "@/lib/schedule";
import { addDays, civilDateOf, daysBetween, dayRange } from "@/lib/time";

export const DAYS_PER_WEEK = 7;

/** How many days ahead to look for a time that suits everyone. */
const SEARCH_DAYS = 14;

export type PlanView = ReturnType<typeof usePlanView>;

/** Which week is showing and where the meeting sits. Days count from today. */
export function usePlanView({ people, duration }: Plan, now: number) {
  const [dayOffset, setDayOffset] = useState(
    () => findOpenDay(people, duration, now) ?? 0,
  );
  const [chosenStart, setChosenStart] = useState<number | null>(null);

  const { zone } = people[0];
  const column = dayOffset % DAYS_PER_WEEK;
  const firstOffset = dayOffset - column;
  // Left to itself, the compiler rebuilds these each time the meeting moves,
  // which redraws every day while the card is dragged.
  const days = useMemo(
    () => daysFrom(firstOffset, zone, now),
    [firstOffset, zone, now],
  );
  const day = days[column];

  const start =
    chosenStart !== null && contains(day, chosenStart)
      ? Math.min(chosenStart, day.end - duration)
      : suggestStart(people, day, duration, now);
  const openDay = findOpenDay(people, duration, now);

  /** Moves the meeting, turning to another day if that's where it lands. */
  function moveTo(instant: number) {
    const next = Math.max(instant, dayAt(0, zone, now).start);
    setChosenStart(next);
    setDayOffset(daysBetween(civilDateOf(now, zone), civilDateOf(next, zone)));
  }

  /** Moves the meeting by a step, carrying on into the next day at midnight. */
  function nudge(step: number) {
    const next = start + step;
    moveTo(next + duration > day.end ? day.end : next);
  }

  /** Moves the meeting by whole days, keeping its time. Stops at today. */
  function shiftDays(count: number) {
    const target = dayAt(Math.max(dayOffset + count, 0), zone, now);
    moveTo(target.start + (start - day.start));
  }

  /** Comes back to the week starting today, keeping the meeting's weekday. */
  function showThisWeek() {
    shiftDays(-firstOffset);
  }

  return {
    zone,
    /** The seven days showing. */
    days,
    week: { start: days[0].start, end: days[DAYS_PER_WEEK - 1].end },
    /** Which of the days the meeting is on. */
    column,
    day,
    isFirstWeek: firstOffset === 0,
    meeting: { start, end: start + duration },
    moveTo,
    nudge,
    shiftDays,
    showThisWeek,
    /** The first start that suits everyone, on any day. */
    firstOpenStart:
      openDay === undefined
        ? undefined
        : suggestStart(people, dayAt(openDay, zone, now), duration, now),
  };
}

function dayAt(offset: number, zone: string, now: number): Range {
  return dayRange(addDays(civilDateOf(now, zone), offset), zone);
}

function daysFrom(offset: number, zone: string, now: number): Range[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, column) =>
    dayAt(offset + column, zone, now),
  );
}

/** The first day from today with a time that suits everyone. */
function findOpenDay(people: Person[], duration: number, now: number) {
  const { zone } = people[0];
  const shared = sharedTime(people);
  return Array.from({ length: SEARCH_DAYS }, (_, offset) => offset).find(
    (offset) => hasMeetingTime(shared, dayAt(offset, zone, now), duration, now),
  );
}
