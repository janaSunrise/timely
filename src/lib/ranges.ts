/** A half-open span of time in epoch milliseconds: `start` is in, `end` is out. */
export type Range = { start: number; end: number };

/** Adds a span to a sorted, non-overlapping list, merging anything it touches. */
export function addRange(ranges: Range[], added: Range): Range[] {
  const merged = { ...added };
  const separate: Range[] = [];

  for (const range of ranges) {
    if (range.end < added.start || range.start > added.end) {
      separate.push(range);
    } else {
      merged.start = Math.min(merged.start, range.start);
      merged.end = Math.max(merged.end, range.end);
    }
  }

  return [...separate, merged].sort((a, b) => a.start - b.start);
}

export function subtractRange(ranges: Range[], removed: Range): Range[] {
  return ranges
    .flatMap((range) => [
      { start: range.start, end: Math.min(range.end, removed.start) },
      { start: Math.max(range.start, removed.end), end: range.end },
    ])
    .filter(isNotEmpty);
}

export function clipRanges(ranges: Range[], bounds: Range): Range[] {
  return ranges
    .map((range) => ({
      start: Math.max(range.start, bounds.start),
      end: Math.min(range.end, bounds.end),
    }))
    .filter(isNotEmpty);
}

/** The time covered by every list. Expects at least one. */
export function intersectAll(lists: Range[][]): Range[] {
  return lists.reduce((shared, ranges) =>
    shared.flatMap((range) => clipRanges(ranges, range)),
  );
}

export function rangeAt(ranges: Range[], instant: number): Range | undefined {
  return ranges.find((range) => contains(range, instant));
}

export function contains({ start, end }: Range, instant: number): boolean {
  return start <= instant && instant < end;
}

/** Whether two ranges share any time. Touching ends don't count. */
export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Whether a single range contains all of `range`. */
export function covers(ranges: Range[], range: Range): boolean {
  return ranges.some(({ start, end }) => start <= range.start && range.end <= end);
}

function isNotEmpty(range: Range) {
  return range.end > range.start;
}
