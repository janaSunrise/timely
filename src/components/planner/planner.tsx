"use client";

import { PlusIcon, SquarePenIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_TITLE,
  isBlank,
  type Person,
  type PersonDetails,
  type Plan,
} from "@/lib/plan";
import {
  addPerson,
  openExample,
  removePerson,
  setTitle,
  startNewPlan,
  updatePerson,
} from "@/lib/plan-actions";
import { useNow, usePlan } from "@/lib/plan-store";
import {
  clipRanges,
  covers,
  rangeAt,
  subtractRange,
  type Range,
} from "@/lib/ranges";
import { addWorkdays } from "@/lib/schedule";
import { SLOT } from "@/lib/time";

import { inkColor } from "./inks";
import { MeetingPanel } from "./meeting-panel";
import { PersonDialog } from "./person-dialog";
import { PersonItem } from "./person-item";
import { PlannerSkeleton } from "./planner-skeleton";
import { SharedPlanDialog } from "./shared-plan-dialog";
import { toastUndo } from "./toast-undo";
import { usePlanView } from "./use-plan-view";
import { Week } from "./week";
import { WeekToolbar } from "./week-toolbar";

export function Planner() {
  const plan = usePlan();
  const now = useNow();

  // Both are only known in the browser.
  if (!plan || now === null) return <PlannerSkeleton />;
  // Another plan starts fresh, with its own week and person showing.
  return <PlannerView key={plan.id} plan={plan} now={now} />;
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
  const isMe = active === people[0];
  const moment =
    pointed === null ? view.meeting : { start: pointed, end: pointed + SLOT };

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
        {/* One row on small screens. On large ones the name gets its own. */}
        <div className="flex shrink-0 flex-wrap items-center">
          <Image src="/logo.png" alt="" width={32} height={32} preload />
          <h1 className="h-9 flex-1 items-center pl-2 font-medium max-lg:sr-only lg:flex">
            Timely
          </h1>
          <input
            aria-label="Plan name"
            placeholder={DEFAULT_TITLE}
            className="min-w-0 flex-1 rounded-lg px-2 py-1 text-2xl font-medium tracking-[-0.03em] text-ellipsis outline-none placeholder:text-muted-foreground hover:bg-accent focus-visible:bg-accent lg:order-1 lg:-mx-3 lg:mt-3 lg:basis-[calc(100%+1.5rem)] lg:px-3 lg:text-3xl"
            value={plan.title}
            onChange={(event) => setTitle(event.target.value)}
          />
          {!isBlank(plan) && (
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-muted-foreground hover:text-foreground"
              aria-label="New plan"
              onClick={() => toastUndo("Started a new plan", startNewPlan())}
            >
              <SquarePenIcon />
            </Button>
          )}
          <ThemeToggle />
          <p className="order-2 hidden pt-1 text-sm text-muted-foreground lg:block">
            Drag down a day to mark when{" "}
            {isMe ? "you’re" : `${active.name} is`} free.
          </p>
        </div>

        {/* People sit in a strip on small screens and a list beside the week. */}
        <div className="-m-1 flex min-h-0 items-center gap-1 scroll-fade-x overflow-x-auto p-1 wide:flex-col wide:items-stretch wide:overflow-visible">
          <ul className="flex shrink-0 gap-1 wide:shrink wide:-m-1 wide:min-h-0 wide:scroll-fade wide:flex-col wide:overflow-y-auto wide:p-1">
            {people.map((person, index) => (
              <PersonItem
                key={person.id}
                person={person}
                color={inkColor(index)}
                moment={moment}
                isFree={isFree(person)}
                hasTimes={clipRanges(person.free, view.week).length > 0}
                homeZone={view.zone}
                isActive={person === active}
                onSelect={() => setActiveId(person.id)}
                onMarkWorkdays={() =>
                  updatePerson(person.id, { free: addWorkdays(person, view.week) })
                }
                onClearWeek={() => clearWithUndo(person, view.week)}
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
            className="shrink-0 gap-3 border-0 px-3 text-muted-foreground wide:self-start"
            onClick={() => setDialog({ open: true, person: null })}
          >
            <PlusIcon />
            Add a person
          </Button>
        </div>
      </section>

      <div className="flex min-h-0 flex-1 flex-col gap-2 wide:col-start-2 wide:row-span-2 wide:row-start-1 lg:gap-3">
        <WeekToolbar plan={plan} view={view} now={now} />
        <div className="min-h-0 flex-1">
          <Week
            people={people}
            active={active}
            meetings={meetings}
            view={view}
            now={now}
            onPoint={handlePoint}
            onShowExample={
              isBlank(plan)
                ? () => toastUndo("Opened the example", openExample(now))
                : undefined
            }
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
      <SharedPlanDialog plan={plan} />
    </div>
  );
}

function removePersonWithUndo(person: Person, index: number) {
  removePerson(person.id);
  toastUndo(`${person.name} removed`, () => addPerson(person, index));
}

function clearWithUndo({ id, free }: Person, week: Range) {
  updatePerson(id, { free: subtractRange(free, week) });
  toastUndo("Week cleared", () => updatePerson(id, { free }));
}
