import { toast } from "sonner";

const UNDO_TIME = 10_000;

export function toastUndo(message: string, onUndo: () => void) {
  toast(message, {
    duration: UNDO_TIME,
    action: { label: "Undo", onClick: onUndo },
  });
}
