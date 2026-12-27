import type { Status } from "@/types/status";

/** What the console knows about one moment. The gateway only counts, so rates are made here. */
export interface Sample {
  at: number;
  /** All that was counted until then, by the name of the virtual server. */
  requests: Record<string, number>;
  refused: Record<string, number>;
}

export interface Point {
  at: number;
  value: number;
}

/** After a change everything is asked again, and a rate over a moment says little. */
const LEAST_TIME = 1000;

/** Five minutes, with one every two seconds. */
const MOST_SAMPLES = 150;

export function sampleOf(status: Status, at: number): Sample {
  const pick = (what: "requests" | "refused") =>
    Object.fromEntries(status.virtual_servers.map((server) => [server.name, server[what]]));
  return { at, requests: pick("requests"), refused: pick("refused") };
}

export function withSample(samples: Sample[], sample: Sample): Sample[] {
  const last = samples.at(-1);
  if (last && sample.at - last.at < LEAST_TIME) return samples;
  return [...samples, sample].slice(-MOST_SAMPLES);
}

/** How much came in each second. After a restart, the gateway counts from zero again. */
export function ratesOf(samples: Sample[], what: "requests" | "refused", server: string): Point[] {
  return samples.slice(1).map((sample, index) => {
    const before = samples[index];
    const seconds = (sample.at - (before?.at ?? sample.at)) / 1000;
    const more = (sample[what][server] ?? 0) - (before?.[what][server] ?? 0);
    return { at: sample.at, value: seconds > 0 ? Math.max(0, more) / seconds : 0 };
  });
}

export function sumOf(all: Point[][]): Point[] {
  const [first = []] = all;
  return first.map(({ at }, index) => ({
    at,
    value: all.reduce((sum, points) => sum + (points[index]?.value ?? 0), 0),
  }));
}

/** The mean of the last moments, because a single one jumps. */
export function latest(points: Point[], count = 5): number {
  const last = points.slice(-count);
  if (last.length === 0) return 0;
  return last.reduce((sum, { value }) => sum + value, 0) / last.length;
}
