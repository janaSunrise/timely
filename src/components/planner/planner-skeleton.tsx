import { DAYS_PER_WEEK } from "./use-plan-view";

/** Holds the planner's place until the browser knows the visitor's time zone. */
export function PlannerSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your plan"
      className="flex h-full flex-col gap-3 wide:grid wide:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-10"
    >
      <div className="grid content-start gap-3">
        <div className="h-10 rounded-lg bg-muted" />
        <div className="h-14 rounded-lg bg-muted" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-7 gap-1 pl-16 sm:gap-2">
        {Array.from({ length: DAYS_PER_WEEK }, (_, day) => (
          <div key={day} className="rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}
