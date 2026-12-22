import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Person, Plan } from "@/lib/plan";
import { addReply, openSharedPlan } from "@/lib/plan-actions";
import { isShareHash, readShareHash, type SharedPlan } from "@/lib/share";

import { DialogFrame } from "./dialog-frame";

const UNDO_TIME = 10_000;

/** Opens when the page was reached by a shared link, and asks what to do. */
export function SharedPlanDialog({ plan }: { plan: Plan }) {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const handleHashChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  if (!isShareHash(hash)) return null;
  const shared = readShareHash(hash);

  function close() {
    window.history.replaceState(null, "", window.location.pathname);
    setHash("");
  }

  return (
    <Dialog open onOpenChange={close}>
      {shared === null ? (
        <DialogFrame
          title="This link is incomplete"
          description="Part of it may have been lost when it was copied. Ask for a new one."
        />
      ) : shared.plan.id === plan.id ? (
        <Reply shared={shared} plan={plan} onDone={close} />
      ) : (
        <Invitation shared={shared} me={plan.people[0]} onDone={close} />
      )}
    </Dialog>
  );
}

type ReplyProps = { shared: SharedPlan; plan: Plan; onDone: () => void };

/** A link for the plan that's already open, sent back with someone's times. */
function Reply({ shared, plan, onDone }: ReplyProps) {
  const { name, id } = shared.sender;

  if (id === plan.people[0].id) {
    return (
      <DialogFrame
        title="This is your own link"
        description="Send it to the people you’re meeting. Their times come back the same way."
      />
    );
  }

  function handleAdd() {
    const undo = addReply(shared);
    onDone();
    toastUndo(`Added ${name}’s times`, undo);
  }

  return (
    <DialogFrame
      title={`${name} sent their times`}
      description="They’ll replace what you have for them. Everyone else stays the same."
    >
      <Button size="lg" className="h-11" onClick={handleAdd}>
        Add {name}’s times
      </Button>
    </DialogFrame>
  );
}

type InvitationProps = { shared: SharedPlan; me: Person; onDone: () => void };

/** Someone else's plan. Whoever opens it says which person they are. */
function Invitation({ shared, me, onDone }: InvitationProps) {
  const { plan, people, sender } = shared;
  const title = plan.title.trim() || "Untitled plan";

  function handleOpen(person: Person) {
    onDone();
    const undo = openSharedPlan(shared, person);
    toastUndo(`Opened ${title}`, undo);
  }

  return (
    <DialogFrame
      title={title}
      description={`${sender.name} wants to find a time. Which one are you? This replaces the plan you have open, and keeps your planned meetings.`}
    >
      <ul className="-mx-3 -my-1 grid max-h-[40dvh] gap-1 overflow-y-auto p-1">
        {people.map((person) => (
          <li key={person.id}>
            <Button
              variant="ghost"
              className="h-11 w-full justify-start gap-2 px-2 text-base"
              onClick={() => handleOpen(person)}
            >
              <span className="truncate">{person.name}</span>
              <span className="text-sm font-normal text-muted-foreground">
                {person.city}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <Button
        variant="secondary"
        size="lg"
        className="h-11"
        onClick={() => handleOpen({ ...me, id: crypto.randomUUID(), free: [] })}
      >
        I’m not on the list
      </Button>
    </DialogFrame>
  );
}

function toastUndo(message: string, onUndo: () => void) {
  toast(message, {
    duration: UNDO_TIME,
    action: { label: "Undo", onClick: onUndo },
  });
}
