import { localPlace, type Place } from "@/lib/places";
import { addRange, type Range } from "@/lib/ranges";
import { addDays, civilDateOf, HOUR, hoursOn } from "@/lib/time";

export type PersonDetails = Place & { name: string };

export type Person = PersonDetails & { id: string; free: Range[] };

export type Meeting = Range & {
  id: string;
  title: string;
  attendees: PersonDetails[];
};

export type Plan = {
  /** Shared links carry this, so a reply finds the plan it belongs to. */
  id: string;
  title: string;
  /** Meeting length in milliseconds. */
  duration: number;
  /** The first person is the one using the app. The week follows their clock. */
  people: Person[];
  meetings: Meeting[];
};

export const DEFAULT_TITLE = "Catch-up";

const EXAMPLE_DAYS = 5;

export function newPlan(): Plan {
  return {
    id: crypto.randomUUID(),
    title: DEFAULT_TITLE,
    duration: HOUR,
    people: [{ ...localPlace(), id: crypto.randomUUID(), name: "You", free: [] }],
    meetings: [],
  };
}

export function planTitle({ title }: Pick<Plan, "title">) {
  return title.trim() || DEFAULT_TITLE;
}

export function isBlank(plan: Plan) {
  const { people } = plan;
  return (
    planTitle(plan) === DEFAULT_TITLE &&
    people.length === 1 &&
    people[0].free.length === 0
  );
}

export function examplePlan(now: number): Plan {
  const home = localPlace();

  const freeAt = (zone: string, from: number, to: number) => {
    const today = civilDateOf(now, zone);
    return Array.from({ length: EXAMPLE_DAYS }, (_, day) =>
      hoursOn(addDays(today, day), from, to, zone),
    );
  };

  return {
    id: crypto.randomUUID(),
    title: "Team catch-up",
    duration: HOUR,
    people: [
      {
        ...home,
        id: "you",
        name: "You",
        // Set by London's clock so the example overlaps wherever it's opened.
        free: freeAt("Europe/London", 12, 15).reduce(
          addRange,
          freeAt(home.zone, 10, 12),
        ),
      },
      {
        id: "maya",
        name: "Maya",
        city: "London",
        zone: "Europe/London",
        free: freeAt("Europe/London", 9, 17),
      },
      {
        id: "kenji",
        name: "Kenji",
        city: "Tokyo",
        zone: "Asia/Tokyo",
        free: freeAt("Asia/Tokyo", 20, 23.5),
      },
    ],
    meetings: [],
  };
}
