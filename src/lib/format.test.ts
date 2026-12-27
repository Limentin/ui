import { expect, it } from "vitest";

import { formatAgo, formatBytes, formatCount, formatRate, ticksFor } from "@/lib/format";

it("writes numbers short", () => {
  expect(formatCount(1284)).toBe("1,284");
  expect(formatCount(12_900)).toBe("12.9K");
  expect(formatRate(3.14)).toBe("3.1");
  expect(formatBytes(0)).toBe("0 B");
  expect(formatBytes(1536)).toBe("1.5 KB");
  expect(formatAgo(7200)).toBe("2 hours ago");
});

it("finds clean numbers for an axis", () => {
  expect(ticksFor(0)).toEqual([0, 1]);
  expect(ticksFor(37)).toEqual([0, 10, 20, 30, 40]);
  expect(ticksFor(0.7)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
});
