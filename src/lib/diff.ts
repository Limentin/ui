export type LineKind = "same" | "added" | "removed" | "skipped";

export interface Line {
  kind: LineKind;
  /** For `skipped`: how many lines are left out. */
  text: string;
}

/** More than this is shown as a whole, because comparing takes the square of it. */
const MOST_LINES = 4000;

/** What is different between two texts, line by line, with a few lines around each change. */
export function diffLines(before: string, after: string, around = 3): Line[] {
  const [old, now] = [before.split("\n"), after.split("\n")];
  let start = 0;
  while (start < old.length && start < now.length && old[start] === now[start]) start += 1;
  let end = 0;
  while (
    end < Math.min(old.length, now.length) - start &&
    old[old.length - 1 - end] === now[now.length - 1 - end]
  ) {
    end += 1;
  }
  const same = (lines: string[]): Line[] => lines.map((text) => ({ kind: "same", text }));
  const middle = compare(old.slice(start, old.length - end), now.slice(start, now.length - end));
  const lines = [
    ...same(old.slice(0, start)),
    ...middle,
    ...same(old.slice(old.length - end, old.length)),
  ];
  return shorten(lines, around);
}

function compare(old: string[], now: string[]): Line[] {
  const removed = old.map((text): Line => ({ kind: "removed", text }));
  const added = now.map((text): Line => ({ kind: "added", text }));
  if (old.length * now.length > MOST_LINES * MOST_LINES) return [...removed, ...added];
  // lengths[i][j]: the longest common part of what comes after old[i] and now[j].
  const lengths = Array.from({ length: old.length + 1 }, () => new Uint32Array(now.length + 1));
  const at = (i: number, j: number) => lengths[i]?.[j] ?? 0;
  for (let i = old.length - 1; i >= 0; i -= 1) {
    const row = lengths[i];
    for (let j = now.length - 1; row && j >= 0; j -= 1) {
      row[j] = old[i] === now[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const lines: Line[] = [];
  let [i, j] = [0, 0];
  while (i < old.length || j < now.length) {
    if (i < old.length && j < now.length && old[i] === now[j]) {
      lines.push({ kind: "same", text: old[i] ?? "" });
      i += 1;
      j += 1;
    } else if (i < old.length && (j >= now.length || at(i + 1, j) >= at(i, j + 1))) {
      lines.push({ kind: "removed", text: old[i] ?? "" });
      i += 1;
    } else {
      lines.push({ kind: "added", text: now[j] ?? "" });
      j += 1;
    }
  }
  return lines;
}

function shorten(lines: Line[], around: number): Line[] {
  const isNear = lines.map(() => false);
  lines.forEach((line, index) => {
    if (line.kind === "same") return;
    isNear.fill(true, Math.max(0, index - around), index + around + 1);
  });
  const short: Line[] = [];
  let skipped = 0;
  const say = () => {
    if (skipped > 0) short.push({ kind: "skipped", text: String(skipped) });
    skipped = 0;
  };
  lines.forEach((line, index) => {
    if (isNear[index]) {
      say();
      short.push(line);
    } else {
      skipped += 1;
    }
  });
  if (short.length > 0) say();
  return short;
}
