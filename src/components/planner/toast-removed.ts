import { toast } from "sonner";

/** Says something was removed and offers to put it back. */
export function toastRemoved(name: string, onUndo: () => void) {
  toast(`${name} removed`, { action: { label: "Undo", onClick: onUndo } });
}
