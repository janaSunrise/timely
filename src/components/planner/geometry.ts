import type { PointerEvent } from "react";

import { sampleLight } from "@/lib/daylight";
import type { Range } from "@/lib/ranges";

/** A position inside an element, as fractions of its width and height. */
export type Point = { x: number; y: number };

/** Where an instant sits along `day`, from 0 at the start to 1 at the end. */
export function fractionOf(instant: number, day: Range) {
  return (instant - day.start) / (day.end - day.start);
}

/** The same, as a CSS length from the top of a column. */
export function topOf(instant: number, day: Range) {
  return `${fractionOf(instant, day) * 100}%`;
}

export function spanStyle(range: Range, day: Range) {
  const height = fractionOf(range.end, day) - fractionOf(range.start, day);
  return { top: topOf(range.start, day), height: `${height * 100}%` };
}

/** Color stops that shade `day` by how light it is in `zone`. */
export function daylightStops(day: Range, zone: string) {
  return sampleLight(day, zone)
    .map(
      ({ instant, light }) =>
        `color-mix(in oklab, var(--day) ${Math.round(light * 100)}%, var(--night)) ${topOf(instant, day)}`,
    )
    .join(", ");
}

/** Where the pointer is inside `element`. */
export function pointIn(element: Element, event: PointerEvent): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return {
    x: (event.clientX - left) / width,
    y: (event.clientY - top) / height,
  };
}

/** Where the pointer is in the week, for things that are dragged across it. */
export function pointInWeek(event: PointerEvent): Point {
  const week = event.currentTarget.closest("[data-week-grid]");
  return pointIn(week ?? event.currentTarget, event);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Where a key press moves a cursor in a column of slots from 0 to `last`. */
export function slotForKey(key: string, slot: number, last: number) {
  const target = {
    ArrowUp: slot - 1,
    ArrowLeft: slot - 1,
    ArrowDown: slot + 1,
    ArrowRight: slot + 1,
    Home: 0,
    End: last,
  }[key];
  return target === undefined ? undefined : clamp(target, 0, last);
}
