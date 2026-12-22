import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/plan";
import { formatMonths } from "@/lib/time";

import { PlannedMeetings } from "./planned-meetings";
import { ShareDialog } from "./share-dialog";
import { DAYS_PER_WEEK, type PlanView } from "./use-plan-view";

type WeekToolbarProps = { plan: Plan; view: PlanView; now: number };

/** Ways to other weeks, what's been planned, and sharing. */
export function WeekToolbar({ plan, view, now }: WeekToolbarProps) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-lg"
        className="-ml-2.5"
        aria-label="Previous week"
        disabled={view.isFirstWeek}
        onClick={() => view.shiftDays(-DAYS_PER_WEEK)}
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="ghost"
        size="lg"
        disabled={view.isFirstWeek}
        onClick={view.showThisWeek}
      >
        Today
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Next week"
        onClick={() => view.shiftDays(DAYS_PER_WEEK)}
      >
        <ChevronRightIcon />
      </Button>
      <h2 className="ml-1 font-medium whitespace-nowrap sm:text-lg/none sm:tracking-tight">
        {formatMonths(view.week, view.zone)}
      </h2>
      <div className="ml-auto flex items-center gap-1">
        <PlannedMeetings meetings={plan.meetings} zone={view.zone} now={now} />
        <ShareDialog plan={plan} now={now} />
      </div>
    </div>
  );
}
