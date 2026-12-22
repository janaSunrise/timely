import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/plan";
import { planMeeting, setDuration } from "@/lib/plan-actions";
import { describeFit, findAbsent } from "@/lib/schedule";
import { formatSpan } from "@/lib/time";

import { DurationStepper } from "./duration-stepper";
import { PlannedMeetings } from "./planned-meetings";
import type { PlanView } from "./use-plan-view";

type MeetingPanelProps = { plan: Plan; view: PlanView; now: number };

/**
 * Where the meeting card is resting, who that suits, and the button to plan it.
 * Small screens put the button beside the time, and keep a fixed height so the
 * week doesn't resize while the card is dragged.
 */
export function MeetingPanel({ plan, view, now }: MeetingPanelProps) {
  const { people, meetings, duration } = plan;
  const { meeting, zone, firstOpenStart } = view;
  const suitsEveryone = findAbsent(people, meeting).length === 0;

  function handlePlan() {
    planMeeting(plan, meeting);
    toast(`Planned for ${formatSpan(meeting, zone)}`);
  }

  return (
    <section
      aria-label="Chosen time"
      className="flex shrink-0 flex-wrap items-center gap-2 lg:gap-y-4 wide:self-start"
    >
      <div className="min-h-15 grow basis-[calc(100%-9rem)] text-sm wide:min-h-0 wide:basis-full">
        <p className="font-semibold wide:text-base">{formatSpan(meeting, zone)}</p>
        <p className="line-clamp-2 text-muted-foreground">
          {describeFit(people, meeting, now)}
        </p>
      </div>
      <div className="order-1 flex items-center gap-2 wide:order-none wide:basis-full">
        <DurationStepper value={duration} onChange={setDuration} />
        <PlannedMeetings meetings={meetings} zone={zone} />
      </div>
      <Button
        size="lg"
        className="px-5"
        disabled={meeting.start < now}
        onClick={handlePlan}
      >
        Plan meeting
      </Button>
      {!suitsEveryone && firstOpenStart !== undefined && (
        <Button
          variant="secondary"
          size="lg"
          className="order-1 px-3 wide:order-none wide:px-4"
          onClick={() => view.moveTo(firstOpenStart)}
        >
          Find a time
        </Button>
      )}
    </section>
  );
}
