import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="flex shrink-0 items-center justify-between py-2 sm:py-4">
      <p className="font-semibold">Timely</p>
      <ThemeToggle />
    </header>
  );
}
