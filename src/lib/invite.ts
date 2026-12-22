import type { Meeting } from "@/lib/plan";
import { formatSpan } from "@/lib/time";

/** A plain-text invite with the meeting in everyone's own time. */
export function inviteText(meeting: Meeting): string {
  const times = meeting.attendees.map(
    ({ name, city, zone }) => `${name} (${city}): ${formatSpan(meeting, zone)}`,
  );
  return [meeting.title, ...times].join("\n");
}

export function calendarFile(meeting: Meeting, createdAt: number): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Timely//EN",
    "BEGIN:VEVENT",
    `UID:${meeting.id}@timely`,
    `DTSTAMP:${calendarStamp(createdAt)}`,
    `DTSTART:${calendarStamp(meeting.start)}`,
    `DTEND:${calendarStamp(meeting.end)}`,
    `SUMMARY:${escapeCalendarText(meeting.title)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

function calendarStamp(instant: number) {
  return new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function escapeCalendarText(text: string) {
  return text.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n");
}
