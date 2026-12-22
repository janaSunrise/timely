import type { Person } from "@/lib/plan";
import { clipRanges, type Range } from "@/lib/ranges";
import { civilDateOf, dayRange } from "@/lib/time";

import { daylightStops, fractionOf } from "./geometry";

type PersonDayProps = { person: Person; color: string; meeting: Range };

/**
 * Someone's own day, midnight to midnight: when it's light where they are, when
 * they're free, and where the meeting lands in it.
 */
export function PersonDay({ person, color, meeting }: PersonDayProps) {
  const { zone, free } = person;
  const day = dayRange(civilDateOf(meeting.start, zone), zone);

  return (
    <span
      aria-hidden
      className="relative mt-2 mb-1 h-1.5 rounded-full inset-ring inset-ring-foreground/10"
      style={{
        backgroundImage: `linear-gradient(to right, ${daylightStops(day, zone)})`,
      }}
    >
      {clipRanges(free, day).map((range) => (
        <span
          key={range.start}
          className="absolute inset-y-0 rounded-full"
          style={{ ...acrossDay(range, day), backgroundColor: color }}
        />
      ))}
      <span
        className="absolute -inset-y-1 min-w-1 rounded-full bg-primary ring-2 ring-background transition-[left] duration-200 ease-glide group-hover/person:ring-accent group-data-[active=true]/person:ring-card motion-reduce:transition-none"
        style={acrossDay(clipRanges([meeting], day)[0], day)}
      />
    </span>
  );
}

function acrossDay(range: Range, day: Range) {
  const start = fractionOf(range.start, day);
  const width = fractionOf(range.end, day) - start;
  return { left: `${start * 100}%`, width: `${width * 100}%` };
}
