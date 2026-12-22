import { MinusIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { DURATIONS } from "./durations";

type DurationStepperProps = {
  value: number;
  onChange: (duration: number) => void;
};

export function DurationStepper({ value, onChange }: DurationStepperProps) {
  const index = DURATIONS.findIndex((duration) => duration.value === value);
  const shorter = DURATIONS[index - 1]?.value;
  const longer = DURATIONS[index + 1]?.value;

  return (
    <div
      role="group"
      aria-label="Meeting length"
      className="flex items-center justify-between rounded-lg bg-muted p-1"
    >
      <Button
        variant="ghost"
        size="icon-lg"
        className="rounded-md"
        aria-label="Shorter meeting"
        disabled={shorter === undefined}
        onClick={() => onChange(shorter)}
      >
        <MinusIcon />
      </Button>
      <span aria-live="polite" className="w-18 text-center text-sm font-medium tabular-nums">
        {DURATIONS[index]?.label}
      </span>
      <Button
        variant="ghost"
        size="icon-lg"
        className="rounded-md"
        aria-label="Longer meeting"
        disabled={longer === undefined}
        onClick={() => onChange(longer)}
      >
        <PlusIcon />
      </Button>
    </div>
  );
}
