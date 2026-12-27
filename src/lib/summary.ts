import { isObject } from "@/lib/schema";
import type { Json } from "@/types/config";

/** What tells the entries of a list apart. It needs no name in front. */
const TELLING = ["name", "address", "path", "matches", "when", "host"];

/** One line about an entry of a list, such as `/api, pool: web`. */
export function summaryOf(entry: Json): string {
  if (!isObject(entry)) return "";
  const first = TELLING.find((key) => typeof entry[key] === "string" && entry[key] !== "");
  const others = Object.entries(entry).filter(([key, value]) => key !== first && value !== "");
  const words = others.map(([key, value]) => (isShort(value) ? `${key}: ${value}` : key));
  return [...(first ? [String(entry[first])] : []), ...words].join(", ");
}

const isShort = (value: Json) => typeof value !== "object";
