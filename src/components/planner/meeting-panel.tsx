import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Person, Plan } from "@/lib/plan";
import { planMeeting, setDuration } from "@/lib/plan-actions";
import { describeFit, findAbsent, findClash } from "@/lib/schedule";
import { formatDate, formatHours, formatSpan } from "@/lib/time";
import { cn } from "@/lib/utils";

import { DurationStepper } from "./duration-stepper";
import type { PlanView } from "./use-plan-view";

type MeetingPanelProps = {
  plan: Plan;
  /** The person whose clock the week is showing. */
  active: Person;
  view: PlanView;
  now: number;
};

/**
 * Where the meeting card is resting, who that suits, and the button to plan it.
 * On small screens the button sits beside the time, and the text keeps a fixed
 * height so the week doesn't resize while the card is dragged.
 */
export function MeetingPanel({ plan, active, view, now }: MeetingPanelProps) {
  const { people, duration, meetings } = plan;
  const { meeting, zone, firstOpenStart } = view;
  const suitsEveryone =
    findAbsent(people, meeting).length === 0 && !findClash(meetings, meeting);
  const isOtherClock = active.zone !== zone;
  const canSuggest = !suitsEveryone && firstOpenStart !== undefined;

  function handlePlan() {
    planMeeting(plan, meeting);
    view.resetStart();
    toast(`Planned for ${formatSpan(meeting, zone)}`);
  }

  return (
    <section
      aria-label="Chosen time"
      className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card wide:max-lg:gap-2 p-3 wide:grid-cols-2 wide:self-end lg:gap-y-4 lg:p-4"
    >
      <div className="min-h-21 text-sm text-muted-foreground wide:col-span-2 wide:min-h-0">
        <p className="wide:max-lg:hidden">
          {formatDate(meeting.start, zone)}
          {isOtherClock && `, in ${people[0].city}`}
        </p>
        <p className="text-lg/snug font-medium tracking-tight whitespace-nowrap text-foreground tabular-nums wide:text-2xl/snug">
          {formatHours(meeting, zone)}
        </p>
        <p className="line-clamp-2">{describeFit(plan, meeting, now)}</p>
      </div>
      <div className="order-1 wide:order-none wide:col-span-2">
        <DurationStepper value={duration} onChange={setDuration} />
      </div>
      <Button
        size="lg"
        className={cn("h-10 px-5", !canSuggest && "wide:col-span-2")}
        disabled={meeting.start < now}
        onClick={handlePlan}
      >
        Plan meeting
      </Button>
      {canSuggest && (
        <Button
          variant="secondary"
          size="lg"
          className="order-1 h-10 px-4 wide:order-none"
          onClick={() => view.moveTo(firstOpenStart)}
        >
          Find a time
        </Button>
      )}
    </section>
  );
}
