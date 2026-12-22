import { toast } from "sonner";

const UNDO_TIME = 10_000;

/** Says what just happened and offers to take it back. */
export function toastUndo(message: string, onUndo: () => void) {
  toast(message, {
    duration: UNDO_TIME,
    action: { label: "Undo", onClick: onUndo },
  });
}
