const INK_COUNT = 5;

/** The color of the person at `index` in the plan. */
export function inkColor(index: number) {
  return `var(--ink-${(index % INK_COUNT) + 1})`;
}

/** A stronger version of an ink, for outlines. */
export function edgeColor(ink: string) {
  return `color-mix(in oklab, ${ink} 50%, var(--foreground))`;
}
