import {
  examplePlan,
  newPlan,
  planTitle,
  type Meeting,
  type Person,
  type Plan,
} from "@/lib/plan";
import { updatePlan } from "@/lib/plan-store";
import { addRange, type Range } from "@/lib/ranges";
import type { SharedPlan } from "@/lib/share";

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

export function planMeeting(plan: Plan, range: Range) {
  addMeeting({
    ...range,
    id: crypto.randomUUID(),
    title: planTitle(plan),
    attendees: plan.people.map(({ name, city, zone }) => ({ name, city, zone })),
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

/** Saves the plan as it is, so its id is still the same when a reply comes. */
export function keepPlan() {
  updatePlan((plan) => plan);
}

export function startNewPlan() {
  return updateWithUndo(({ people: [me], meetings }) => ({
    ...newPlan(),
    people: [{ ...me, free: [] }],
    meetings,
  }));
}

export function openExample(now: number) {
  return updateWithUndo(({ meetings }) => ({ ...examplePlan(now), meetings }));
}

export function openSharedPlan({ plan, people }: SharedPlan, me: Person) {
  return updateWithUndo(({ meetings }) => ({
    ...plan,
    meetings,
    people: [me, ...people.filter(({ id }) => id !== me.id)],
  }));
}

/** Takes in the sender's times, and anyone they added. */
export function addReply({ sender, people }: SharedPlan) {
  return updateWithUndo((plan) => {
    const known = new Set(plan.people.map(({ id }) => id));
    return {
      ...plan,
      people: [
        ...plan.people.map((person) =>
          person.id === sender.id ? sender : person,
        ),
        ...people.filter(({ id }) => !known.has(id)),
      ],
    };
  });
}

/** Returns a function that puts the plan back. */
function updateWithUndo(change: (plan: Plan) => Plan) {
  let before: Plan;
  updatePlan((plan) => {
    before = plan;
    return change(plan);
  });
  return () => updatePlan(() => before);
}
