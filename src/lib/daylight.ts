import type { Range } from "@/lib/ranges";
import { HOUR, MINUTE, wallClock } from "@/lib/time";

/** Every UTC offset in use is a multiple of this, so no hour falls between steps. */
const STEP = 15 * MINUTE;

const SUNRISE = 5;
const SUNSET = 21;
const TWILIGHT_HOURS = 3;

const HOURS_PER_MARK = 3;

/** How light it is at an hour of the day: 0 at night, 1 in daytime. */
function lightAt(hour: number): number {
  const hoursFromNight = Math.min(hour - SUNRISE, SUNSET - hour);
  return Math.min(Math.max(hoursFromNight / TWILIGHT_HOURS, 0), 1);
}

type LightSample = { instant: number; light: number };

/** Hourly light levels across a span, as lived by someone in `zone`. */
export function sampleLight(range: Range, zone: string): LightSample[] {
  const samples: LightSample[] = [];
  for (let instant = range.start; instant <= range.end; instant += HOUR) {
    samples.push({ instant, light: lightAt(hourOfDay(instant, zone)) });
  }
  return samples;
}

/** Every third hour on the clock in `zone`, to rule and label a day with. */
export function hourMarks(range: Range, zone: string): number[] {
  const marks: number[] = [];
  for (let instant = range.start; instant < range.end; instant += STEP) {
    if (hourOfDay(instant, zone) % HOURS_PER_MARK === 0) marks.push(instant);
  }
  return marks;
}

/** The hour in `zone`, with minutes as a fraction. */
function hourOfDay(instant: number, zone: string) {
  return (wallClock(instant, zone) / HOUR) % 24;
}
