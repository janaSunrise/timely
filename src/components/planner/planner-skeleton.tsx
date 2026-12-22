/** Holds the planner's place until the browser knows the visitor's time zone. */
export function PlannerSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your plan"
      className="flex h-full flex-col gap-3 wide:grid wide:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-8"
    >
      <div className="flex shrink-0 flex-col gap-3">
        <div className="h-9 rounded-lg bg-muted" />
        <div className="h-15 rounded-lg bg-muted lg:h-64" />
        <div className="mt-auto hidden h-55 rounded-2xl bg-card wide:block" />
      </div>
      <div className="min-h-0 flex-1 pt-19 pl-13 sm:pl-16">
        <div className="h-full rounded-lg bg-muted" />
      </div>
    </div>
  );
}
