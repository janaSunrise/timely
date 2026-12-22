import { MoreHorizontalIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Person } from "@/lib/plan";
import { formatTime, formatWeekday } from "@/lib/time";

type PersonItemProps = {
  person: Person;
  color: string;
  /** The moment to show on this person's clock. */
  instant: number;
  isActive: boolean;
  onSelect: () => void;
  onMarkWorkdays: () => void;
  onClearWeek: () => void;
  onEdit: () => void;
  /** Left out for the person using the app, who can't be removed. */
  onRemove?: () => void;
};

/** Someone in the plan. Picking them picks up their ink. */
export function PersonItem({
  person,
  color,
  instant,
  isActive,
  onSelect,
  onMarkWorkdays,
  onClearWeek,
  onEdit,
  onRemove,
}: PersonItemProps) {
  const time = formatTime(instant, person.zone);
  const weekday = formatWeekday(instant, person.zone);

  return (
    <li
      data-active={isActive}
      className="flex shrink-0 items-center rounded-lg pr-1 transition-colors wide:pr-2 hover:bg-accent data-[active=true]:bg-card"
    >
      <button
        type="button"
        aria-pressed={isActive}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1.5 pl-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring wide:gap-3 wide:pl-3"
      >
        <span
          className="grain size-6 shrink-0 rounded-sm wide:size-8 wide:rounded-md"
          style={{ backgroundColor: color }}
        />
        <span className="min-w-0 flex-1">
          <span className="block max-w-32 truncate font-semibold wide:max-w-none">{person.name}</span>
          <span className="hidden truncate text-sm text-muted-foreground wide:block">
            {person.city}
          </span>
          <span className="block text-sm whitespace-nowrap text-muted-foreground tabular-nums wide:hidden">
            {time} {weekday}
          </span>
        </span>
        <span className="hidden text-right wide:block">
          <span className="block font-medium">{time}</span>
          <span className="block text-sm text-muted-foreground">{weekday}</span>
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="wide:ml-1"
              aria-label={`Options for ${person.name}`}
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={onMarkWorkdays}>
            Mark weekdays 9 to 5 as free
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onClearWeek}>
            Clear this week
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onEdit}>Edit name and city</DropdownMenuItem>
          {onRemove && (
            <DropdownMenuItem variant="destructive" onClick={onRemove}>
              Remove {person.name}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
