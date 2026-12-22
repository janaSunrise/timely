import { CheckIcon } from "lucide-react";

import { hourMarks } from "@/lib/daylight";
import type { Meeting, Person } from "@/lib/plan";
import { clipRanges, type Range } from "@/lib/ranges";
import { sharedTime } from "@/lib/schedule";
import { formatDate, formatHours, formatTime, HOUR } from "@/lib/time";
import { cn } from "@/lib/utils";

import { daylightStops, spanStyle, topOf } from "./geometry";
import { edgeColor, inkColor } from "./inks";
import { usePainting, type Grip } from "./use-painting";

/** Inks are sheer, and sheerer in a crowd, so overlaps stay clear. */
const INK_STRENGTH = 0.8;
const CROWD = 3;

/** Every block leaves the same margin inside its day. */
const BLOCK = "absolute inset-x-0.5 rounded-sm sm:inset-x-1";

type DayColumnProps = {
  people: Person[];
  /** The person whose free time is being marked. */
  active: Person;
  /** Meetings already planned. */
  meetings: Meeting[];
  day: Range;
  now: number;
  /** The meeting being placed. */
  meeting: Range;
  onPaint: (free: Range[]) => void;
  onRemove: (block: Range) => void;
  onPoint: (instant: number | null, isMarking: boolean) => void;
};

export function DayColumn({
  people,
  active,
  meetings,
  day,
  now,
  meeting,
  onPaint,
  onRemove,
  onPoint,
}: DayColumnProps) {
  const painting = usePainting({
    day,
    free: active.free,
    onPaint,
    onRemove,
    onPoint,
  });
  const { drawing, preview } = painting;

  // Shared time follows the block being dragged, not just the saved plan.
  const current = people.map((person) =>
    person === active ? { ...person, free: painting.free } : person,
  );
  const shared = clipRanges(sharedTime(current), day);
  const activeColor = inkColor(people.indexOf(active));

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`Free time for ${active.name} on ${formatDate(day.start, people[0].zone)}`}
      aria-valuemin={0}
      aria-valuemax={painting.lastSlot}
      aria-valuenow={painting.slot}
      aria-valuetext={formatTime(painting.slotStart, active.zone)}
      className="@container relative isolate cursor-crosshair touch-none overflow-hidden outline-none select-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring"
      style={{
        backgroundImage: `linear-gradient(to bottom, ${daylightStops(day, active.zone)})`,
      }}
      {...painting.handlers}
    >
      <HourLines day={day} zone={active.zone} />
      {current.map((person, index) => (
        <Ink
          key={person.id}
          ranges={clipRanges(person.free, day)}
          day={day}
          color={inkColor(index)}
          strength={INK_STRENGTH * Math.min(1, CROWD / people.length)}
        />
      ))}
      {shared.map((range) => (
        <SharedBlock
          key={range.start}
          range={range}
          day={day}
          zone={active.zone}
          isLabelled={clipRanges([meeting, ...meetings], range).length === 0}
        />
      ))}
      {preview && (
        <div
          className={cn(
            BLOCK,
            "pointer-events-none grid place-content-center border border-dashed text-xs/none tabular-nums",
          )}
          style={{ ...spanStyle(preview, day), borderColor: edgeColor(activeColor) }}
        >
          <span className="hidden @min-[4rem]:inline">
            {formatTime(preview.start, active.zone)}
          </span>
        </div>
      )}
      {clipRanges(painting.free, day).map((block, index) => (
        <EditableBlock key={index} block={block} day={day} color={activeColor} />
      ))}
      {meetings.map((planned) =>
        clipRanges([planned], day).map((range) => (
          <PlannedBlock
            key={planned.id}
            title={planned.title}
            range={range}
            day={day}
          />
        )),
      )}
      {drawing && <DrawingTimes range={drawing} day={day} zone={active.zone} />}
      {now > day.start && <Past until={Math.min(now, day.end)} day={day} />}
    </div>
  );
}

function HourLines({ day, zone }: { day: Range; zone: string }) {
  return hourMarks(day, zone)
    .filter((instant) => instant > day.start)
    .map((instant) => (
      <div
        key={instant}
        className="pointer-events-none absolute inset-x-0 h-px bg-foreground/7"
        style={{ top: topOf(instant, day) }}
      />
    ));
}

type InkProps = { ranges: Range[]; day: Range; color: string; strength: number };

/** One person's free time. Inks deepen each other where they overlap. */
function Ink({ ranges, day, color, strength }: InkProps) {
  return ranges.map((range, index) => (
    <div
      key={index}
      className={cn(
        BLOCK,
        "pointer-events-none mix-blend-multiply transition-[top,height] duration-200 ease-glide motion-reduce:transition-none dark:mix-blend-screen",
      )}
      style={{ ...spanStyle(range, day), backgroundColor: color, opacity: strength }}
    />
  ));
}

type SharedBlockProps = {
  range: Range;
  day: Range;
  zone: string;
  isLabelled: boolean;
};

/** Time that suits everyone. It covers the inks, so it always looks the same. */
function SharedBlock({ range, day, zone, isLabelled }: SharedBlockProps) {
  const length = range.end - range.start;

  return (
    <div
      className={cn(
        BLOCK,
        "pointer-events-none grid place-content-center bg-together text-center text-xs/tight text-together-foreground",
      )}
      style={spanStyle(range, day)}
    >
      {isLabelled && length >= HOUR && (
        <span className="hidden font-medium @min-[4rem]:inline">Everyone</span>
      )}
      {isLabelled && length >= 2 * HOUR && (
        <span className="hidden whitespace-nowrap tabular-nums @min-[6rem]:inline">
          {formatHours(range, zone)}
        </span>
      )}
    </div>
  );
}

type EditableBlockProps = { block: Range; day: Range; color: string };

/** The outline of the active person's block, with grips to resize it. */
function EditableBlock({ block, day, color }: EditableBlockProps) {
  return (
    <div
      className={cn(BLOCK, "group/block cursor-grab border-[1.5px]")}
      style={{
        ...spanStyle(block, day),
        borderColor: edgeColor(color),
        color: edgeColor(color),
      }}
    >
      <GripHandle side="start" />
      <GripHandle side="end" />
    </div>
  );
}

function GripHandle({ side }: { side: Grip }) {
  return (
    <div
      data-grip={side}
      className={cn(
        "absolute inset-x-0 h-1/4 max-h-3 cursor-ns-resize",
        "after:pointer-events-none after:absolute after:inset-x-0 after:mx-auto after:h-0.5 after:w-4 after:rounded-full after:bg-current after:opacity-0 after:transition-opacity group-hover/block:after:opacity-100",
        side === "start" ? "top-0 after:top-1" : "bottom-0 after:bottom-1",
      )}
    />
  );
}

type PlannedBlockProps = { title: string; range: Range; day: Range };

/** A meeting that's been planned: settled on paper, with a tick. */
function PlannedBlock({ title, range, day }: PlannedBlockProps) {
  return (
    <div
      className={cn(
        BLOCK,
        "pointer-events-none flex min-h-4 items-center justify-center gap-1 bg-popover px-1.5 text-[0.6875rem]/none font-medium text-popover-foreground inset-ring inset-ring-primary",
      )}
      style={spanStyle(range, day)}
    >
      <CheckIcon className="size-3 shrink-0" strokeWidth={3} />
      <span className="hidden truncate py-px @min-[4rem]:block">{title}</span>
    </div>
  );
}

type DrawingTimesProps = { range: Range; day: Range; zone: string };

/** Start and end times on a block while it's being drawn, moved or resized. */
function DrawingTimes({ range, day, zone }: DrawingTimesProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 hidden place-items-center @min-[4rem]:grid"
      style={spanStyle(range, day)}
    >
      <span className="rounded-sm bg-foreground px-2 py-1 text-xs/tight font-medium whitespace-nowrap text-background tabular-nums">
        {formatTime(range.start, zone)}
        <br />
        {formatTime(range.end, zone)}
      </span>
    </div>
  );
}

/** Dims the hours that have gone, down to a line at the present moment. */
function Past({ until, day }: { until: number; day: Range }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 bg-background/60",
        until < day.end && "border-b-2 border-foreground/70",
      )}
      style={{ height: topOf(until, day) }}
    />
  );
}
