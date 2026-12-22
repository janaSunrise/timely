import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { KeyboardEvent, PointerEvent } from "react";

import { Button } from "@/components/ui/button";
import { hourMarks } from "@/lib/daylight";
import type { Person } from "@/lib/plan";
import { setDuration, updatePerson } from "@/lib/plan-actions";
import type { Range } from "@/lib/ranges";
import {
  formatDayNumber,
  formatHour,
  formatSpan,
  formatTime,
  formatWeekday,
  HOUR,
  SLOT,
} from "@/lib/time";
import { cn } from "@/lib/utils";

import { DayColumn } from "./day-column";
import { nearestDuration } from "./durations";
import { fractionOf, pointInWeek, topOf, type Point } from "./geometry";
import { useCardDrag } from "./use-card-drag";
import { DAYS_PER_WEEK, type PlanView } from "./use-plan-view";

type WeekProps = {
  people: Person[];
  active: Person;
  view: PlanView;
  now: number;
  onPoint: (instant: number | null) => void;
};

export function Week({ people, active, view, now, onPoint }: WeekProps) {
  const { zone, days } = view;

  return (
    <div className="grid h-full grid-cols-[3.5rem_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-x-2 gap-y-2 wide:gap-y-3">
      <div className="flex items-center justify-end">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous week"
          disabled={view.isFirstWeek}
          onClick={() => view.shiftDays(-DAYS_PER_WEEK)}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next week"
          onClick={() => view.shiftDays(DAYS_PER_WEEK)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div className="grid grid-cols-7 items-center">
        {days.map(({ start }) => (
          <p key={start} className="text-center text-sm text-muted-foreground">
            {formatWeekday(start, zone)}{" "}
            <span className="block font-semibold text-foreground sm:inline">
              {formatDayNumber(start, zone)}
            </span>
          </p>
        ))}
      </div>

      <HourGutter day={view.day} zone={active.zone} />
      <div data-week-grid className="relative grid min-h-0 grid-cols-7">
        {days.map((day) => (
          <div key={day.start} className="grid px-0.5 sm:px-1">
            <DayColumn
              people={people}
              active={active}
              day={day}
              now={now}
              meeting={view.meeting}
              onPaint={(free) => updatePerson(active.id, { free })}
              onPoint={onPoint}
            />
          </div>
        ))}
        <MeetingCard view={view} />
      </div>
    </div>
  );
}

/** Hours on the clock of whoever is being painted. */
function HourGutter({ day, zone }: { day: Range; zone: string }) {
  return (
    <div aria-hidden className="relative text-xs text-muted-foreground">
      {hourMarks(day, zone).map((instant) => (
        <span
          key={instant}
          className={cn(
            "absolute right-1 whitespace-nowrap",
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

/**
 * The meeting itself. Drag it anywhere in the week or use the arrow keys, and
 * drag its lower edge to change how long it lasts.
 */
function MeetingCard({ view }: { view: PlanView }) {
  const { days, day, column, meeting, zone } = view;
  const start = fractionOf(meeting.start, day);
  const height = fractionOf(meeting.end, day) - start;

  const isShort = meeting.end - meeting.start < HOUR;

  function moveCard({ x, y }: Point) {
    const target = days[Math.round(x * DAYS_PER_WEEK)];
    const slots = Math.round((y * (target.end - target.start)) / SLOT);
    view.moveTo(target.start + slots * SLOT);
  }

  const card = useCardDrag({
    rest: { x: column / DAYS_PER_WEEK, y: start },
    limit: { x: (DAYS_PER_WEEK - 1) / DAYS_PER_WEEK, y: 1 - height },
    onMove: moveCard,
  });

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const move = {
      ArrowUp: () => view.nudge(-SLOT),
      ArrowDown: () => view.nudge(SLOT),
      ArrowLeft: () => view.shiftDays(-1),
      ArrowRight: () => view.shiftDays(1),
    }[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Meeting. Up and down change the time, left and right change the day."
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(start * 100)}
      aria-valuetext={formatSpan(meeting, zone)}
      className={cn(
        "group/card @container absolute z-10 w-1/7 cursor-grab touch-none px-1 outline-none select-none active:cursor-grabbing sm:px-1.5",
        "transition-[left,top,height,scale] motion-reduce:transition-none",
        card.isDragging ? "scale-105 duration-75" : "duration-500 ease-settle",
      )}
      style={{
        left: `${card.position.x * 100}%`,
        top: `${card.position.y * 100}%`,
        height: `${height * 100}%`,
      }}
      onKeyDown={handleKeyDown}
      {...card.handlers}
    >
      <div
        className={cn(
          "relative grid h-full min-h-4 place-items-center rounded-sm bg-card font-semibold text-foreground shadow-md ring-2 ring-primary group-focus-visible/card:ring-4",
          isShort ? "text-[0.6875rem]/none" : "text-sm/none",
        )}
      >
        <span className="hidden whitespace-nowrap @min-[4rem]:inline">{formatTime(meeting.start, zone)}</span>
        <LengthHandle view={view} />
      </div>
    </div>
  );
}

/** The grip on the meeting's lower edge. It snaps to the lengths on offer. */
function LengthHandle({ view }: { view: PlanView }) {
  const { day, meeting } = view;

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    // Settle on this start, so a new length doesn't suggest a different one.
    view.moveTo(meeting.start);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const end = day.start + pointInWeek(event).y * (day.end - day.start);
    const next = nearestDuration(end - meeting.start, day.end - meeting.start);
    if (next !== meeting.end - meeting.start) setDuration(next);
  }

  return (
    <div
      aria-hidden
      className="absolute inset-x-0 -bottom-3 grid h-3.5 cursor-ns-resize touch-none place-items-center"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
    >
      <span className="h-1.5 w-5 rounded-full bg-primary ring-2 ring-card" />
    </div>
  );
}
