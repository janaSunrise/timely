import { useState, type KeyboardEvent, type PointerEvent } from "react";

import {
  addRange,
  clipRanges,
  rangeAt,
  subtractRange,
  type Range,
} from "@/lib/ranges";
import { HOUR, SLOT } from "@/lib/time";

import { clamp, pointIn, slotForKey } from "./geometry";

/** Put this in a grip's `data-grip` so dragging it resizes the block it's on. */
export type Grip = "start" | "end";

/** A drag in progress. `range` is the block being drawn, moved or resized. */
type Stroke = {
  /** Free time without the block being dragged. */
  others: Range[];
  origin: number;
  range: Range;
  /** The block as the pointer reaches `instant`. */
  follow: (instant: number) => Range;
  /** Free time if the pointer lifts without having moved. */
  clicked: Range[];
  /** The block a click takes away, if there was one under the pointer. */
  removed: Range | null;
  hasMoved: boolean;
};

type PaintingOptions = {
  day: Range;
  free: Range[];
  onPaint: (free: Range[]) => void;
  /** Reports a block that was clicked away, so it can be offered back. */
  onRemove: (block: Range) => void;
  /**
   * Reports the time under the pointer or keyboard, or null when it leaves, and
   * whether that time is being marked.
   */
  onPoint: (instant: number | null, isMarking: boolean) => void;
};

/**
 * Edits free time in a day column. Dragging empty time draws a block, dragging a
 * block moves it and dragging a grip resizes it. A click adds an hour or
 * removes the block under it.
 */
export function usePainting({
  day,
  free,
  onPaint,
  onRemove,
  onPoint,
}: PaintingOptions) {
  const [stroke, setStroke] = useState<Stroke | null>(null);
  const [cursor, setCursor] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);

  const slotCount = Math.ceil((day.end - day.start) / SLOT);
  const lastSlot = slotCount - 1;
  const slot = Math.min(cursor, lastSlot);
  const instantOfSlot = (index: number) => day.start + index * SLOT;

  function slotUnder(event: PointerEvent<HTMLElement>) {
    const { y } = pointIn(event.currentTarget, event);
    return clamp(Math.floor(y * slotCount), 0, lastSlot);
  }

  function endStroke() {
    setStroke(null);
    onPoint(null, false);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const index = slotUnder(event);
    const grip = (event.target as HTMLElement).dataset.grip as Grip | undefined;
    const next = beginStroke(free, day, instantOfSlot(index), grip);
    setCursor(index);
    setStroke(next);
    setHovered(null);
    onPoint(next.range.start, true);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const instant = instantOfSlot(slotUnder(event));
    if (!stroke) {
      setHovered(instant);
      onPoint(instant, false);
      return;
    }
    const range = stroke.follow(instant);
    const hasMoved = stroke.hasMoved || instant !== stroke.origin;
    const isSame =
      hasMoved === stroke.hasMoved &&
      range.start === stroke.range.start &&
      range.end === stroke.range.end;
    if (isSame) return;
    setStroke({ ...stroke, range, hasMoved });
    onPoint(range.start, true);
  }

  function handlePointerUp() {
    if (!stroke) return;
    onPaint(
      stroke.hasMoved ? addRange(stroke.others, stroke.range) : stroke.clicked,
    );
    if (!stroke.hasMoved && stroke.removed) onRemove(stroke.removed);
    endStroke();
  }

  function handlePointerLeave() {
    setHovered(null);
    if (!stroke) onPoint(null, false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const isToggle = event.key === " " || event.key === "Enter";
    const next = isToggle ? slot : slotForKey(event.key, slot, lastSlot);
    if (next === undefined) return;

    event.preventDefault();
    const range = slotRange(instantOfSlot(next));
    setCursor(next);
    onPoint(range.start, false);

    if (isToggle) {
      const isFree = rangeAt(free, range.start);
      onPaint(isFree ? subtractRange(free, range) : addRange(free, range));
    }
  }

  return {
    /** The block being drawn, moved or resized. */
    drawing: stroke?.range ?? null,
    /** The hour a click would add, when the pointer is over empty time. */
    preview:
      hovered === null || rangeAt(free, hovered) ? null : hourFrom(hovered, day),
    free: stroke ? addRange(stroke.others, stroke.range) : free,
    slot,
    lastSlot,
    slotStart: instantOfSlot(slot),
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: endStroke,
      onPointerLeave: handlePointerLeave,
      onKeyDown: handleKeyDown,
      onBlur: () => onPoint(null, false),
    },
  };
}

function beginStroke(
  free: Range[],
  day: Range,
  origin: number,
  grip: Grip | undefined,
): Stroke {
  const held = rangeAt(free, origin);
  if (!held) {
    return {
      others: free,
      origin,
      range: slotRange(origin),
      follow: (instant) => slotsBetween(origin, instant),
      clicked: addRange(free, hourFrom(origin, day)),
      removed: null,
      hasMoved: false,
    };
  }

  const [block] = clipRanges([held], day);
  const others = subtractRange(free, block);
  const follow = {
    start: (instant: number) => slotsBetween(instant, block.end - SLOT),
    end: (instant: number) => slotsBetween(block.start, instant),
    body: (instant: number) => shiftWithin(block, instant - origin, day),
  }[grip ?? "body"];

  return {
    others,
    origin,
    range: block,
    follow,
    clicked: others,
    removed: block,
    hasMoved: false,
  };
}

/** An hour from `start`, cut short if the day ends first. */
function hourFrom(start: number, day: Range): Range {
  return { start, end: Math.min(start + HOUR, day.end) };
}

function slotRange(start: number): Range {
  return { start, end: start + SLOT };
}

/** Covers both slots and everything between them, in either order. */
function slotsBetween(a: number, b: number): Range {
  return { start: Math.min(a, b), end: Math.max(a, b) + SLOT };
}

function shiftWithin(range: Range, shift: number, bounds: Range): Range {
  const allowed = clamp(
    shift,
    bounds.start - range.start,
    bounds.end - range.end,
  );
  return { start: range.start + allowed, end: range.end + allowed };
}
