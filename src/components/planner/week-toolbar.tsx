import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Meeting } from "@/lib/plan";
import { formatMonths } from "@/lib/time";

import { PlannedMeetings } from "./planned-meetings";
import { DAYS_PER_WEEK, type PlanView } from "./use-plan-view";

type WeekToolbarProps = { view: PlanView; meetings: Meeting[] };

/** Which month is showing, the way to other weeks, and what's been planned. */
export function WeekToolbar({ view, meetings }: WeekToolbarProps) {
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
        size="icon-lg"
        aria-label="Next week"
        onClick={() => view.shiftDays(DAYS_PER_WEEK)}
      >
        <ChevronRightIcon />
      </Button>
      <h2 className="ml-1 text-sm font-medium whitespace-nowrap sm:text-base">
        {formatMonths(view.week, view.zone)}
      </h2>
      <div className="-mr-2 ml-auto flex items-center gap-1">
        <PlannedMeetings meetings={meetings} zone={view.zone} />
        <ThemeToggle />
      </div>
    </div>
  );
}
