import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found | Timely" };

export default function NotFound() {
  return (
    <main className="grid h-dvh place-content-center justify-items-center gap-6 p-4 text-center">
      <Image src="/logo.png" alt="" width={56} height={56} />
      <div className="grid gap-2">
        <h1 className="text-3xl font-medium tracking-[-0.03em]">
          There’s nothing at this address
        </h1>
        <p className="text-muted-foreground">
          If someone sent you a plan, ask them to copy the link again.
        </p>
      </div>
      <Button
        size="lg"
        className="h-11 px-5"
        nativeButton={false}
        render={<Link href="/" />}
      >
        Go to your plan
      </Button>
    </main>
  );
}
