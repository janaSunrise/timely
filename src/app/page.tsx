import { Planner } from "@/components/planner/planner";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-6xl flex-col overflow-hidden px-4 pb-4 sm:px-8 sm:pb-8">
      <SiteHeader />
      <main className="min-h-0 flex-1">
        <Planner />
      </main>
    </div>
  );
}
