import {
  CalendarCheckIcon,
  CalendarPlusIcon,
  CopyIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { calendarFile, inviteText } from "@/lib/invite";
import type { Meeting } from "@/lib/plan";
import { addMeeting, removeMeeting } from "@/lib/plan-actions";
import { formatSpan } from "@/lib/time";

import { DialogFrame } from "./dialog-frame";
import { toastUndo } from "./toast-undo";

type PlannedMeetingsProps = { meetings: Meeting[]; zone: string; now: number };

/** A button counting the meetings still to come, which opens the list of them. */
export function PlannedMeetings({ meetings, zone, now }: PlannedMeetingsProps) {
  const [open, setOpen] = useState(false);
  const upcoming = meetings.filter(({ end }) => end > now);
  if (upcoming.length === 0 && !open) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            className="tabular-nums"
            aria-label={`Planned meetings: ${upcoming.length}`}
          />
        }
      >
        <CalendarCheckIcon data-icon="inline-start" />
        <span>
          {upcoming.length}
          <span className="hidden sm:inline"> planned</span>
        </span>
      </DialogTrigger>
      <DialogFrame
        title="Planned meetings"
        description={
          upcoming.length > 0
            ? "Invites list the time in everyone’s own city."
            : "Nothing planned. Pick a time and press Plan meeting."
        }
      >
        <ul className="-mx-2 grid max-h-[50dvh] gap-2 scroll-fade overflow-y-auto px-2">
          {upcoming.map((meeting) => (
            <MeetingItem key={meeting.id} meeting={meeting} zone={zone} />
          ))}
        </ul>
      </DialogFrame>
    </Dialog>
  );
}

function MeetingItem({ meeting, zone }: { meeting: Meeting; zone: string }) {
  return (
    <li className="rounded-lg bg-muted p-2">
      <div className="flex items-start gap-2 pl-2.5">
        <div className="min-w-0 flex-1 py-1">
          <p className="truncate font-medium">{meeting.title}</p>
          <p className="text-muted-foreground">{formatSpan(meeting, zone)}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${meeting.title}`}
          onClick={() => removeMeetingWithUndo(meeting)}
        >
          <XIcon />
        </Button>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button variant="ghost" onClick={() => copyInvite(meeting)}>
          <CopyIcon data-icon="inline-start" />
          Copy invite
        </Button>
        <Button variant="ghost" onClick={() => downloadCalendarFile(meeting)}>
          <CalendarPlusIcon data-icon="inline-start" />
          Add to calendar
        </Button>
      </div>
    </li>
  );
}

function removeMeetingWithUndo(meeting: Meeting) {
  removeMeeting(meeting.id);
  toastUndo(`${meeting.title} removed`, () => addMeeting(meeting));
}

async function copyInvite(meeting: Meeting) {
  try {
    await navigator.clipboard.writeText(inviteText(meeting));
    toast("Invite copied, with everyone’s local time");
  } catch {
    toast("Your browser blocked copying. Allow clipboard access and try again.");
  }
}

function downloadCalendarFile(meeting: Meeting) {
  const file = new Blob([calendarFile(meeting, Date.now())], {
    type: "text/calendar",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${meeting.title}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
