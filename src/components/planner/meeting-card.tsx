import type { KeyboardEvent, PointerEvent } from "react";

import { setDuration } from "@/lib/plan-actions";
import { formatSpan, formatTime, HOUR, SLOT } from "@/lib/time";
import { cn } from "@/lib/utils";

import { nearestDuration } from "./durations";
import { fractionOf, pointInWeek, type Point } from "./geometry";
import { useCardDrag } from "./use-card-drag";
import { DAYS_PER_WEEK, type PlanView } from "./use-plan-view";

type MeetingCardProps = {
  view: PlanView;
  /** Whose clock the hours beside the week are on. */
  zone: string;
};

/**
 * The meeting being placed. Drag it anywhere in the week or use the arrow keys,
 * and drag its lower edge to change how long it lasts.
 */
export function MeetingCard({ view, zone }: MeetingCardProps) {
  const { days, day, column, meeting } = view;
  const length = meeting.end - meeting.start;
  const start = fractionOf(meeting.start, day);
  const height = fractionOf(meeting.end, day) - start;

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
        "group/card @container absolute z-10 w-1/7 cursor-grab touch-none px-0.5 outline-none select-none active:cursor-grabbing sm:px-1",
        "transition-[left,top,height,scale] motion-reduce:transition-none",
        card.isDragging ? "scale-103 duration-75" : "duration-280 ease-glide",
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
          "relative grid h-full min-h-4 place-content-center rounded-sm bg-primary text-center font-medium whitespace-nowrap text-primary-foreground tabular-nums shadow-lift outline-offset-2 outline-ring group-focus-visible/card:outline-2",
          length < HOUR ? "text-[0.6875rem]/none" : "text-sm/tight",
        )}
      >
        <span className="hidden @min-[4rem]:inline">
          {formatTime(meeting.start, zone)}
        </span>
        {length >= 2 * HOUR && (
          <span className="hidden text-xs/tight font-normal @min-[4rem]:inline">
            to {formatTime(meeting.end, zone)}
          </span>
        )}
        <LengthHandle view={view} isShort={length < HOUR} />
      </div>
    </div>
  );
}

type LengthHandleProps = { view: PlanView; isShort: boolean };

/** The grip on the meeting's lower edge. It snaps to the lengths on offer. */
function LengthHandle({ view, isShort }: LengthHandleProps) {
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
      className="absolute inset-x-0 -bottom-2.5 h-4 cursor-ns-resize touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
    >
      {!isShort && (
        <span className="mx-auto mt-0.5 block h-0.5 w-5 rounded-full bg-primary-foreground/60" />
      )}
    </div>
  );
}
