import { isObject, type Option, type Shape, shapeOf } from "@/lib/schema";
import type { Json } from "@/types/config";
import type { Schema } from "@/types/schema";

/** A setting at the top of the config. */
export interface Setting extends Option {
  /** What the entries of this list are called by, if it is one. */
  key: "name" | "address" | null;
}

export function settingsOf(schema: Schema): Setting[] {
  const all = shapeOf(schema, schema);
  if (all.kind !== "table") return [];
  return all.options.map((option) => ({ ...option, key: keyOf(option.shape()) }));
}

function keyOf(shape: Shape): Setting["key"] {
  if (shape.kind !== "list" || shape.items.kind !== "table") return null;
  const names = shape.items.options.filter((one) => one.isRequired).map(({ name }) => name);
  return names.includes("name") ? "name" : names.includes("address") ? "address" : null;
}

/** The shape of one entry, or of the whole setting if it isn't a list with names. */
export function shapeOfPart(setting: Setting): Shape {
  const shape = setting.shape();
  return setting.key !== null && shape.kind === "list" ? shape.items : shape;
}

/** What the config API calls an entry: UDP can listen where TCP does. */
export function nameOf(setting: Setting, entry: Json): string {
  if (!isObject(entry) || setting.key === null) return "";
  const name = String(entry[setting.key] ?? "");
  return setting.key === "address" && entry.protocol === "udp" ? `udp:${name}` : name;
}

export const editPath = (setting: string, entry?: string) =>
  ["/edit", setting, ...(entry === undefined ? [] : [entry])].map(encodePart).join("/");

const encodePart = (part: string, index: number) => (index ? encodeURIComponent(part) : part);

const ABBREVIATIONS: Record<string, string> = {
  acme: "ACME",
  ai: "AI",
  api: "API",
  dns: "DNS",
  mcp: "MCP",
  mqtt: "MQTT",
  quic: "QUIC",
  webrtc: "WebRTC",
};

/** `virtual_servers` for people. */
export function titleOf(setting: string): string {
  const words = setting.split("_").map((word) => ABBREVIATIONS[word] ?? word);
  const title = words.join(" ");
  return title.charAt(0).toUpperCase() + title.slice(1);
}
