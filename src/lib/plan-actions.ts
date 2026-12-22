import type { Meeting, Person, Plan } from "@/lib/plan";
import { updatePlan } from "@/lib/plan-store";
import { addRange, type Range } from "@/lib/ranges";

export function setTitle(title: string) {
  updatePlan((plan) => ({ ...plan, title }));
}

export function setDuration(duration: number) {
  updatePlan((plan) => ({ ...plan, duration }));
}

/** Adds someone at the end, or at `index` to put them back where they were. */
export function addPerson(person: Person, index = Infinity) {
  updatePlan((plan) => ({
    ...plan,
    people: plan.people.toSpliced(index, 0, person),
  }));
}

export function updatePerson(id: string, changes: Partial<Person>) {
  updatePlan((plan) => ({
    ...plan,
    people: plan.people.map((person) =>
      person.id === id ? { ...person, ...changes } : person,
    ),
  }));
}

export function addFreeTime(id: string, range: Range) {
  updatePlan((plan) => ({
    ...plan,
    people: plan.people.map((person) =>
      person.id === id
        ? { ...person, free: addRange(person.free, range) }
        : person,
    ),
  }));
}

export function removePerson(id: string) {
  updatePlan((plan) => ({
    ...plan,
    people: plan.people.filter((person) => person.id !== id),
  }));
}

/** Adds a meeting for everyone in the plan, keeping their time zones with it. */
export function planMeeting({ title, people }: Plan, range: Range) {
  addMeeting({
    ...range,
    id: crypto.randomUUID(),
    title: title.trim() || "Meeting",
    attendees: people.map(({ name, city, zone }) => ({ name, city, zone })),
  });
}

export function addMeeting(meeting: Meeting) {
  updatePlan((plan) => ({
    ...plan,
    meetings: [...plan.meetings, meeting].sort((a, b) => a.start - b.start),
  }));
}

export function removeMeeting(id: string) {
  updatePlan((plan) => ({
    ...plan,
    meetings: plan.meetings.filter((meeting) => meeting.id !== id),
  }));
}
