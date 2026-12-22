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
import type { Range } from "@/lib/ranges";
import { formatTime, formatWeekday } from "@/lib/time";
import { cn } from "@/lib/utils";

import { edgeColor } from "./inks";
import { PersonDay } from "./person-day";

type PersonItemProps = {
  person: Person;
  color: string;
  /** The meeting, or the time being pointed at. */
  moment: Range;
  isFree: boolean;
  /** Whether they've marked any time in the week showing. */
  hasTimes: boolean;
  /** The zone the week is in. Days are only named where they differ from it. */
  homeZone: string;
  isActive: boolean;
  onSelect: () => void;
  onMarkWorkdays: () => void;
  onClearWeek: () => void;
  onEdit: () => void;
  /** Left out for the person using the app, who can't be removed. */
  onRemove?: () => void;
};

/** Someone in the plan, with their clock. Picking them picks up their ink. */
export function PersonItem({
  person,
  color,
  moment,
  isFree,
  hasTimes,
  homeZone,
  isActive,
  onSelect,
  onMarkWorkdays,
  onClearWeek,
  onEdit,
  onRemove,
}: PersonItemProps) {
  const instant = moment.start;
  const weekday = formatWeekday(instant, person.zone);
  const isOtherDay = weekday !== formatWeekday(instant, homeZone);

  return (
    <li
      data-active={isActive}
      className="group/person flex shrink-0 items-center rounded-lg pr-1 transition-colors hover:bg-accent data-[active=true]:bg-card"
    >
      <button
        type="button"
        aria-pressed={isActive}
        onClick={onSelect}
        className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-lg py-2 pr-2 pl-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring wide:grid-cols-[auto_minmax(0,1fr)_auto]"
      >
        <InkDrop color={color} isFilled={isFree} />
        <span className="max-w-32 truncate font-medium wide:max-w-none">
          {person.name}
        </span>
        <span className="col-start-2 text-sm whitespace-nowrap tabular-nums wide:col-start-3 wide:row-start-1 wide:text-right wide:text-base">
          {isOtherDay && (
            <span className="text-muted-foreground">{weekday} </span>
          )}
          {formatTime(instant, person.zone)}
        </span>
        <span className="hidden truncate text-sm text-muted-foreground wide:col-start-2 wide:block">
          {person.city}
        </span>
        <span className="hidden text-right text-sm text-muted-foreground wide:block">
          {isFree ? "Free" : hasTimes ? "Busy" : "No times yet"}
        </span>
        <span className="hidden lg:col-span-full lg:grid">
          <PersonDay person={person} color={color} meeting={moment} />
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-muted-foreground"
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
          <DropdownMenuItem disabled={!hasTimes} onClick={onClearWeek}>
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

/** Someone's ink: a full drop while they're free, an empty one while they're not. */
function InkDrop({ color, isFilled }: { color: string; isFilled: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-4 rounded-full border-[1.5px] transition-colors",
        !isFilled && "bg-transparent!",
      )}
      style={{ backgroundColor: color, borderColor: edgeColor(color) }}
    />
  );
}
