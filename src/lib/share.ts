import type { Person, Plan } from "@/lib/plan";
import { addRange } from "@/lib/ranges";
import { HOUR, MINUTE, SLOT } from "@/lib/time";

const HASH_PREFIX = "#plan=";

/** Links can be edited by anyone, so what they hold is capped. */
const MAX_PEOPLE = 30;
const MAX_TEXT = 80;
const MAX_DURATION = 24 * HOUR;

export type SharedPlan = {
  plan: Pick<Plan, "id" | "title" | "duration">;
  people: Person[];
  /** Whoever made the link. */
  sender: Person;
};

/**
 * A link holding the whole plan. It sits after the #, which browsers don't send
 * to the server. Planned meetings and time already gone are left out.
 */
export function shareLink({ id, title, duration, people }: Plan, now: number) {
  const data = {
    id,
    title,
    duration,
    people: people.map(({ free, ...person }) => ({
      ...person,
      free: free
        .filter(({ end }) => end > now)
        .flatMap(({ start, end }) => [start / MINUTE, end / MINUTE]),
    })),
  };
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${HASH_PREFIX}${encode(JSON.stringify(data))}`;
}

export function isShareHash(hash: string) {
  return hash.startsWith(HASH_PREFIX);
}

/** The plan in a link, or null if the link is damaged. */
export function readShareHash(hash: string): SharedPlan | null {
  try {
    const data = JSON.parse(decode(hash.slice(HASH_PREFIX.length)));
    const people: Person[] = data.people.slice(0, MAX_PEOPLE).map(readPerson);
    const duration = Number(data.duration);
    if (people.length === 0 || !(duration >= SLOT && duration <= MAX_DURATION)) {
      return null;
    }
    return {
      plan: { id: readText(data.id), title: readText(data.title), duration },
      people,
      sender: people[0],
    };
  } catch {
    return null;
  }
}

type PersonData = Record<"id" | "name" | "city" | "zone", unknown> & {
  free: unknown[];
};

function readPerson({ id, name, city, zone, free }: PersonData): Person {
  const times = free.map((minutes) => Number(minutes) * MINUTE);
  const ranges = times
    .map((start, index) => ({ start, end: times[index + 1] }))
    .filter(({ start, end }, index) => index % 2 === 0 && end > start);

  return {
    id: readText(id),
    name: readText(name),
    city: readText(city),
    // Throws on a zone the browser doesn't know, which rejects the link.
    zone: new Intl.DateTimeFormat("en", {
      timeZone: readText(zone),
    }).resolvedOptions().timeZone,
    free: ranges.reduce(addRange, []),
  };
}

function readText(value: unknown) {
  if (typeof value !== "string") throw new TypeError("Expected text");
  return value.slice(0, MAX_TEXT);
}

/** Base64 for URLs, by way of UTF-8 so names in any script survive. */
function encode(text: string) {
  const bytes = new TextEncoder().encode(text);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function decode(code: string) {
  const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder().decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
  );
}
