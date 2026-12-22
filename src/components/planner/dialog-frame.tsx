import type { ReactNode } from "react";

import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type DialogFrameProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

/** The heading and spacing every dialog shares, with the close button in line. */
export function DialogFrame({ title, description, children }: DialogFrameProps) {
  return (
    <DialogContent className="gap-6 rounded-3xl p-6 *:data-[slot=dialog-close]:top-7 *:data-[slot=dialog-close]:right-4.5">
      <DialogHeader>
        <DialogTitle className="truncate py-1 pr-8 text-lg font-medium">
          {title}
        </DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {children}
    </DialogContent>
  );
}
