"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Person, PersonDetails, Plan } from "@/lib/plan";
import {
  addPerson,
  removePerson,
  setTitle,
  updatePerson,
} from "@/lib/plan-actions";
import { useNow, usePlan } from "@/lib/plan-store";
import { covers, rangeAt, subtractRange } from "@/lib/ranges";
import { addWorkdays } from "@/lib/schedule";

import { inkColor } from "./inks";
import { MeetingPanel } from "./meeting-panel";
import { PersonDialog } from "./person-dialog";
import { PersonItem } from "./person-item";
import { PlannerSkeleton } from "./planner-skeleton";
import { toastRemoved } from "./toast-removed";
import { usePlanView } from "./use-plan-view";
import { Week } from "./week";
import { WeekToolbar } from "./week-toolbar";

export function Planner() {
  const plan = usePlan();
  const now = useNow();

  // Both are only known in the browser.
  if (!plan || now === null) return <PlannerSkeleton />;
  return <PlannerView plan={plan} now={now} />;
}

function PlannerView({ plan, now }: { plan: Plan; now: number }) {
  const { people, meetings } = plan;
  const view = usePlanView(plan, now);
  const [activeId, setActiveId] = useState(people[0].id);
  const [pointed, setPointed] = useState<number | null>(null);
  const [isMarking, setIsMarking] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; person: Person | null }>({
    open: false,
    person: null,
  });
  const active = people.find(({ id }) => id === activeId) ?? people[0];

  function handlePoint(instant: number | null, isMarkingIt: boolean) {
    setPointed(instant);
    setIsMarking(isMarkingIt);
  }

  /** Free at the time being pointed at, or for the whole meeting otherwise. */
  function isFree(person: Person) {
    if (pointed === null) return covers(person.free, view.meeting);
    if (isMarking && person === active) return true;
    return rangeAt(person.free, pointed) !== undefined;
  }

  function savePerson(details: PersonDetails) {
    if (dialog.person) {
      updatePerson(dialog.person.id, details);
    } else {
      const id = crypto.randomUUID();
      addPerson({ ...details, id, free: [] });
      setActiveId(id);
    }
    setDialog({ ...dialog, open: false });
  }

  return (
    <div className="flex h-full flex-col gap-3 wide:grid wide:grid-cols-[18rem_minmax(0,1fr)] wide:grid-rows-[minmax(0,auto)_1fr] lg:gap-x-8">
      <section className="flex min-h-0 min-w-0 shrink-0 flex-col gap-2 wide:shrink lg:gap-5">
        <div className="shrink-0">
          <p className="hidden h-9 items-center text-sm text-muted-foreground lg:flex">
            Timely
          </p>
          <input
            aria-label="Plan name"
            placeholder="Name this plan"
            className="-ml-3 w-[calc(100%+0.75rem)] rounded-lg px-3 py-1 text-2xl font-medium tracking-[-0.03em] outline-none placeholder:text-muted-foreground hover:bg-accent focus-visible:bg-accent lg:text-3xl"
            value={plan.title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <p className="hidden pt-1 text-sm text-muted-foreground lg:block">
            Drag down a day to mark when{" "}
            {active.name === "You" ? "you’re" : `${active.name} is`} free.
          </p>
        </div>

        {/* People sit in a strip on small screens and a list beside the week. */}
        <div className="-m-1 flex min-h-0 items-center gap-1 overflow-x-auto p-1 wide:flex-col wide:items-stretch wide:overflow-visible">
          <ul className="flex shrink-0 gap-1 wide:shrink wide:-m-1 wide:min-h-0 wide:flex-col wide:overflow-y-auto wide:p-1">
            {people.map((person, index) => (
              <PersonItem
                key={person.id}
                person={person}
                color={inkColor(index)}
                instant={pointed ?? view.meeting.start}
                isFree={isFree(person)}
                homeZone={view.zone}
                isActive={person === active}
                onSelect={() => setActiveId(person.id)}
                onMarkWorkdays={() =>
                  updatePerson(person.id, { free: addWorkdays(person, view.week) })
                }
                onClearWeek={() =>
                  updatePerson(person.id, {
                    free: subtractRange(person.free, view.week),
                  })
                }
                onEdit={() => setDialog({ open: true, person })}
                onRemove={
                  index === 0 ? undefined : () => removePersonWithUndo(person, index)
                }
              />
            ))}
          </ul>
          <Button
            variant="ghost"
            size="lg"
            className="shrink-0 px-3 text-muted-foreground wide:self-start"
            onClick={() => setDialog({ open: true, person: null })}
          >
            <PlusIcon data-icon="inline-start" />
            Add a person
          </Button>
        </div>
      </section>

      <div className="flex min-h-0 flex-1 flex-col gap-2 wide:col-start-2 wide:row-span-2 wide:row-start-1 lg:gap-3">
        <WeekToolbar view={view} meetings={meetings} />
        <div className="min-h-0 flex-1">
          <Week
            people={people}
            active={active}
            meetings={meetings}
            view={view}
            now={now}
            onPoint={handlePoint}
          />
        </div>
      </div>

      <MeetingPanel plan={plan} active={active} view={view} now={now} />

      <PersonDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ ...dialog, open })}
        person={dialog.person}
        now={now}
        onSave={savePerson}
      />
    </div>
  );
}

function removePersonWithUndo(person: Person, index: number) {
  removePerson(person.id);
  toastRemoved(person.name, () => addPerson(person, index));
}
