import { HOUR, MINUTE } from "@/lib/time";

/** The meeting lengths on offer, shortest first. */
export const DURATIONS = [
  { value: 30 * MINUTE, label: "30 min" },
  { value: HOUR, label: "1 hour" },
  { value: 90 * MINUTE, label: "1½ hours" },
  { value: 2 * HOUR, label: "2 hours" },
  { value: 3 * HOUR, label: "3 hours" },
];

/** The length on offer closest to `length`, among those no longer than `limit`. */
export function nearestDuration(length: number, limit: number) {
  return DURATIONS.map(({ value }) => value)
    .filter((value) => value <= limit)
    .reduce(
      (best, value) =>
        Math.abs(value - length) < Math.abs(best - length) ? value : best,
      DURATIONS[0].value,
    );
}
