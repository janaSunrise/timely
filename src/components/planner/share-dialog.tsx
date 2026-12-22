import { Share2Icon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Plan } from "@/lib/plan";
import { keepPlan, updatePerson } from "@/lib/plan-actions";
import { shareLink } from "@/lib/share";

import { DialogFrame } from "./dialog-frame";

type ShareDialogProps = { plan: Plan; now: number };

/** Copies a link that others open to add their own times. */
export function ShareDialog({ plan, now }: ShareDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="secondary"
            size="lg"
            className="px-3"
            aria-label="Share plan"
          />
        }
      >
        <Share2Icon />
        <span className="hidden sm:inline">Share</span>
      </DialogTrigger>
      <DialogFrame
        title="Share this plan"
        description="People open the link, mark when they’re free, and send you a link back."
      >
        <ShareForm plan={plan} now={now} onDone={() => setOpen(false)} />
      </DialogFrame>
    </Dialog>
  );
}

type ShareFormProps = ShareDialogProps & { onDone: () => void };

function ShareForm({ plan, now, onDone }: ShareFormProps) {
  const [me, ...others] = plan.people;
  const [name, setName] = useState(me.name === "You" ? "" : me.name);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const named = { ...me, name: name.trim() };
    try {
      await navigator.clipboard.writeText(
        shareLink({ ...plan, people: [named, ...others] }, now),
      );
    } catch {
      toast("Your browser blocked copying. Allow clipboard access and try again.");
      return;
    }
    if (named.name === me.name) keepPlan();
    else updatePerson(me.id, { name: named.name });
    toast("Link copied");
    onDone();
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="share-name">Your name</Label>
        <Input
          id="share-name"
          className="h-10"
          autoComplete="given-name"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <Button type="submit" size="lg" className="h-11" disabled={!name.trim()}>
        Copy link
      </Button>
      <p className="text-sm text-muted-foreground">
        The plan travels inside the link, so nothing is uploaded. If you change
        it later, share a new link.
      </p>
    </form>
  );
}
