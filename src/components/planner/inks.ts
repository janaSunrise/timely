const INK_COUNT = 5;

export function inkColor(index: number) {
  return `var(--ink-${(index % INK_COUNT) + 1})`;
}

export function edgeColor(ink: string) {
  return `color-mix(in oklab, ${ink} 45%, var(--foreground))`;
}
