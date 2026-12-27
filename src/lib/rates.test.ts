import { describe, expect, it } from "vitest";

import { latest, ratesOf, type Sample, sumOf, withSample } from "@/lib/rates";

const sample = (at: number, requests: number): Sample => ({
  at,
  requests: { shop: requests },
  refused: {},
});

describe("ratesOf", () => {
  it("divides what came by the time that passed", () => {
    const samples = [sample(0, 100), sample(2000, 120), sample(3000, 125)];
    expect(ratesOf(samples, "requests", "shop")).toEqual([
      { at: 2000, value: 10 },
      { at: 3000, value: 5 },
    ]);
  });

  it("starts again at zero after a restart, and for a server that is new", () => {
    expect(ratesOf([sample(0, 100), sample(1000, 3)], "requests", "shop")[0]?.value).toBe(0);
    expect(ratesOf([sample(0, 1), sample(1000, 3)], "requests", "blog")[0]?.value).toBe(0);
  });
});

describe("withSample", () => {
  it("forgets the oldest, and leaves out what comes too soon", () => {
    let samples: Sample[] = [];
    for (let at = 0; at < 400; at += 1) samples = withSample(samples, sample(at * 2000, at));
    expect(samples).toHaveLength(150);
    expect(samples[0]?.requests.shop).toBe(250);
    expect(withSample(samples, sample(399 * 2000 + 500, 0))).toBe(samples);
  });
});

describe("sumOf and latest", () => {
  it("adds up all servers and smooths the end", () => {
    const one = [1, 2, 3].map((value) => ({ at: value, value }));
    expect(sumOf([one, one]).map(({ value }) => value)).toEqual([2, 4, 6]);
    expect(latest(one, 2)).toBe(2.5);
    expect(latest([])).toBe(0);
  });
});
