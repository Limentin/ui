import { describe, expect, it } from "vitest";

import { diffLines } from "@/lib/diff";

const lines = (count: number) => Array.from({ length: count }, (_, index) => `line ${index}`);
const show = (before: string, after: string) =>
  diffLines(before, after, 1).map(({ kind, text }) => `${kind} ${text}`);

describe("diffLines", () => {
  it("shows a change with the lines around it, and counts the rest", () => {
    const before = lines(10);
    const after = before.with(5, "other");
    expect(show(before.join("\n"), after.join("\n"))).toEqual([
      "skipped 4",
      "same line 4",
      "removed line 5",
      "added other",
      "same line 6",
      "skipped 3",
    ]);
  });

  it("finds what was added and what was removed", () => {
    expect(show("a\nb\nc", "a\nx\nb\nc")).toEqual(["same a", "added x", "same b", "skipped 1"]);
    expect(show("a\nb\nc", "a\nc")).toEqual(["same a", "removed b", "same c"]);
  });

  it("has nothing to say about equal texts", () => {
    expect(show("a\nb", "a\nb")).toEqual([]);
  });

  it("can always lead from the one text to the other", () => {
    const [before, after] = ["a b c d e f g", "x b d c e g h i"].map((text) => text.split(" "));
    const all = diffLines(before?.join("\n") ?? "", after?.join("\n") ?? "", 100);
    const side = (other: string) =>
      all.filter(({ kind }) => kind !== other).map(({ text }) => text);
    expect(side("added")).toEqual(before);
    expect(side("removed")).toEqual(after);
  });
});
