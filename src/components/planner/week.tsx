import type { ReactNode } from "react";

import { hourMarks } from "@/lib/daylight";
import type { Meeting, Person } from "@/lib/plan";
import { addFreeTime, updatePerson } from "@/lib/plan-actions";
import { addRange, clipRanges, contains, type Range } from "@/lib/ranges";
import { lastWeekAgain } from "@/lib/schedule";
import {
  formatDayNumber,
  formatHour,
  formatHours,
  formatWeekday,
} from "@/lib/time";
import { cn } from "@/lib/utils";

import { DayColumn } from "./day-column";
import { EmptyWeek } from "./empty-week";
import { topOf } from "./geometry";
import { MeetingCard } from "./meeting-card";
import { toastUndo } from "./toast-undo";
import type { PlanView } from "./use-plan-view";

type WeekProps = {
  people: Person[];
  active: Person;
  meetings: Meeting[];
  view: PlanView;
  now: number;
  onPoint: (instant: number | null, isMarking: boolean) => void;
  /** Offered while the whole plan is blank. */
  onShowExample?: () => void;
};

export function Week({
  people,
  active,
  meetings,
  view,
  now,
  onPoint,
  onShowExample,
}: WeekProps) {
  const { days, day: meetingDay, meeting, week, zone } = view;
  const isEmpty = clipRanges(active.free, week).length === 0;
  const lastWeek = isEmpty ? lastWeekAgain(active, week) : [];

  function offerBack(block: Range) {
    toastUndo(`${formatHours(block, active.zone)} removed`, () =>
      addFreeTime(active.id, block),
    );
  }

  function repeatLastWeek() {
    updatePerson(active.id, { free: lastWeek.reduce(addRange, active.free) });
  }

  function findFillAction() {
    if (lastWeek.length > 0) {
      return { label: "Repeat last week", onClick: repeatLastWeek };
    }
    return onShowExample && { label: "Show an example", onClick: onShowExample };
  }

  return (
    <div className="grid h-full grid-cols-[2.75rem_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-x-2 gap-y-2 text-xs sm:grid-cols-[3.5rem_minmax(0,1fr)]">
      <p className="line-clamp-2 self-baseline-last text-right sm:block sm:max-w-22 sm:justify-self-end sm:truncate text-muted-foreground">
        {active.city}
      </p>
      <div className="grid grid-cols-7 self-baseline-last sm:text-sm">
        {days.map((day) => (
          <DayHeading
            key={day.start}
            number={formatDayNumber(day.start, zone)}
            isMeetingDay={day === meetingDay}
          >
            {contains(day, now) ? "Today" : formatWeekday(day.start, zone)}
          </DayHeading>
        ))}
      </div>

      <HourGutter day={meetingDay} zone={active.zone} />
      <div data-week-grid className="relative min-h-0">
        <div className="absolute inset-0 grid grid-cols-7 gap-px overflow-hidden rounded-lg bg-border">
          {days.map((day) => (
            <DayColumn
              key={day.start}
              people={people}
              active={active}
              meetings={meetings}
              day={day}
              now={now}
              meeting={meeting}
              onPaint={(free) => updatePerson(active.id, { free })}
              onRemove={offerBack}
              onPoint={onPoint}
            />
          ))}
        </div>
        {isEmpty && <EmptyWeek action={findFillAction()} />}
        <MeetingCard view={view} zone={active.zone} />
      </div>
    </div>
  );
}

type DayHeadingProps = {
  number: string;
  isMeetingDay: boolean;
  children: ReactNode;
};

function DayHeading({ number, isMeetingDay, children }: DayHeadingProps) {
  return (
    <p
      className={cn(
        "text-center tabular-nums transition-colors",
        isMeetingDay ? "font-medium text-foreground" : "text-muted-foreground",
      )}
    >
      {children} <span className="block sm:inline">{number}</span>
    </p>
  );
}

/** Hours on the clock of whoever is being marked. */
function HourGutter({ day, zone }: { day: Range; zone: string }) {
  return (
    <div aria-hidden className="relative text-muted-foreground tabular-nums">
      {hourMarks(day, zone).map((instant) => (
        <span
          key={instant}
          className={cn(
            "absolute right-0 whitespace-nowrap",
            instant > day.start && "-translate-y-1/2",
          )}
          style={{ top: topOf(instant, day) }}
        >
          {formatHour(instant, zone)}
        </span>
      ))}
    </div>
  );
}
