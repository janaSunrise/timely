import { hourMarks } from "@/lib/daylight";
import type { Person } from "@/lib/plan";
import { clipRanges, type Range } from "@/lib/ranges";
import { sharedTime } from "@/lib/schedule";
import { formatDate, formatTime, HOUR } from "@/lib/time";
import { cn } from "@/lib/utils";

import { daylightStops, spanStyle, topOf } from "./geometry";
import { edgeColor, inkColor } from "./inks";
import { usePainting, type Grip } from "./use-painting";

/** Inks are a little sheer, and sheerer in a crowd, so overlaps stay clear. */
const INK_STRENGTH = 0.85;
const CROWD = 3;

type DayColumnProps = {
  people: Person[];
  /** The person whose free time is being marked. */
  active: Person;
  day: Range;
  now: number;
  meeting: Range;
  onPaint: (free: Range[]) => void;
  onPoint: (instant: number | null) => void;
};

export function DayColumn({
  people,
  active,
  day,
  now,
  meeting,
  onPaint,
  onPoint,
}: DayColumnProps) {
  const painting = usePainting({ day, free: active.free, onPaint, onPoint });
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
      className="@container relative isolate cursor-crosshair touch-none overflow-hidden rounded-lg outline-none select-none focus-visible:ring-3 focus-visible:ring-ring"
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
          isLabelled={
            range.end - range.start >= HOUR &&
            clipRanges([range], meeting).length === 0
          }
        />
      ))}
      {preview && (
        <div
          className="pointer-events-none absolute inset-x-1 rounded-sm border-2 border-dashed"
          style={{ ...spanStyle(preview, day), borderColor: edgeColor(activeColor) }}
        />
      )}
      {clipRanges(painting.free, day).map((block, index) => (
        <EditableBlock key={index} block={block} day={day} color={activeColor} />
      ))}
      {drawing && <DrawingTimes range={drawing} day={day} zone={active.zone} />}
      {now > day.start && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 border-b-2 border-foreground/60 bg-background/55"
          style={{ height: topOf(Math.min(now, day.end), day) }}
        />
      )}
    </div>
  );
}

function HourLines({ day, zone }: { day: Range; zone: string }) {
  return hourMarks(day, zone)
    .filter((instant) => instant > day.start)
    .map((instant) => (
      <div
        key={instant}
        className="pointer-events-none absolute inset-x-0 h-px bg-foreground/8"
        style={{ top: topOf(instant, day) }}
      />
    ));
}

type InkProps = { ranges: Range[]; day: Range; color: string; strength: number };

/** One person's free time. Two inks make a third colour where they overlap. */
function Ink({ ranges, day, color, strength }: InkProps) {
  return ranges.map((range, index) => (
    <div
      key={index}
      className="pointer-events-none absolute inset-x-1 rounded-sm mix-blend-multiply transition-[top,height] duration-300 ease-glide motion-reduce:transition-none dark:mix-blend-screen"
      style={{ ...spanStyle(range, day), backgroundColor: color, opacity: strength }}
    />
  ));
}

type SharedBlockProps = { range: Range; day: Range; isLabelled: boolean };

/** Time that suits everyone. It covers the inks, so it always looks the same. */
function SharedBlock({ range, day, isLabelled }: SharedBlockProps) {
  return (
    <div
      className="grain pointer-events-none absolute inset-x-1 grid place-items-center rounded-sm bg-together text-xs/none font-semibold text-together-foreground"
      style={spanStyle(range, day)}
    >
      {isLabelled && <span className="hidden @min-[4rem]:block">Everyone</span>}
    </div>
  );
}

type EditableBlockProps = { block: Range; day: Range; color: string };

/** The outline of the active person's block, with grips to resize it. */
function EditableBlock({ block, day, color }: EditableBlockProps) {
  return (
    <div
      className="absolute inset-x-1 cursor-grab rounded-sm border-2"
      style={{ ...spanStyle(block, day), borderColor: edgeColor(color) }}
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
        side === "start" ? "top-0" : "bottom-0",
      )}
    />
  );
}

type DrawingTimesProps = { range: Range; day: Range; zone: string };

/** Start and end times on a block while it's being drawn, moved or resized. */
function DrawingTimes({ range, day, zone }: DrawingTimesProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-1 hidden place-items-center @min-[4rem]:grid"
      style={spanStyle(range, day)}
    >
      <span className="rounded-sm bg-foreground px-1.5 py-1 text-center text-[0.6875rem]/tight font-semibold whitespace-nowrap text-background">
        {formatTime(range.start, zone)}
        <br />
        {formatTime(range.end, zone)}
      </span>
    </div>
  );
}
