import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EmptyWeekProps = {
  /** Left out when the week before is empty too. */
  onRepeat?: () => void;
};

/**
 * Says how to fill a week with nothing marked in it. It sits over the small
 * hours, and lets the pointer through so the days beneath can still be marked.
 */
export function EmptyWeek({ onRepeat }: EmptyWeekProps) {
  return (
    <div className="pointer-events-none absolute top-2 left-2 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-1 rounded-lg bg-popover py-1 pr-1 pl-3 text-sm text-popover-foreground shadow-lift">
      <p className="py-2 pr-2">
        No times this week.
        <span className={cn(onRepeat && "hidden sm:inline")}>
          {" "}
          Drag down a day to add some.
        </span>
      </p>
      {onRepeat && (
        <Button
          variant="secondary"
          size="lg"
          className="pointer-events-auto rounded-md"
          onClick={onRepeat}
        >
          Repeat last week
        </Button>
      )}
    </div>
  );
}
