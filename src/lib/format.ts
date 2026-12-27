const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });

/** 1,284 or 12.9K. */
export function formatCount(value: number): string {
  return value < 10_000 ? whole.format(value) : compact.format(value);
}

/** The same with a decimal for small ones. */
export function formatRate(value: number): string {
  return value < 100 ? fine.format(value) : formatCount(value);
}

export function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  const step = bytes < 1 ? 0 : Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 4);
  return `${fine.format(bytes / 1024 ** step)} ${units[step]}`;
}

/** The unit that fits, for `Intl.RelativeTimeFormat`. */
export function ago(seconds: number): [number, "second" | "minute" | "hour" | "day"] {
  if (seconds < 60) return [-Math.round(seconds), "second"];
  if (seconds < 3600) return [-Math.round(seconds / 60), "minute"];
  if (seconds < 86_400) return [-Math.round(seconds / 3600), "hour"];
  return [-Math.round(seconds / 86_400), "day"];
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatAgo(seconds: number): string {
  return relative.format(...ago(seconds));
}

/** Clean numbers for an axis, from zero to above the largest value. */
export function ticksFor(largest: number, count = 4): number[] {
  if (largest <= 0) return [0, 1];
  const rough = largest / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((one) => one * power).find((one) => one >= rough) ?? power * 10;
  const ticks = [0];
  while ((ticks.at(-1) ?? 0) < largest) ticks.push(Number((ticks.length * step).toPrecision(12)));
  return ticks;
}
