import { ask, askJson, askText, type Options } from "@/api/client";
import type { Applied, Captured, Change, Json, JsonObject, Version } from "@/types/config";
import type { Schema } from "@/types/schema";
import type { Me, Status, WantedState } from "@/types/status";

/** Addresses stay readable in the change log: a colon may stand in a path. */
const name = (text: string) => encodeURIComponent(text).replaceAll("%3A", ":");

export const getMe = () => askJson<Me>("me");
export const getStatus = () => askJson<Status>("status");
export const getStatusText = () => askText("status?format=text");
export const getSchema = () => askJson<Schema>("schema");

// ------------------------------------------------------------------------------------- the config

export async function getConfig(): Promise<{ text: string; version: number }> {
  const response = await ask("config");
  // It begins with `W/` when the gateway has packed the answer on its way.
  const version = Number(/^(?:W\/)?"(\d+)"$/.exec(response.headers.get("etag") ?? "")?.[1]);
  return { text: await response.text(), version };
}

/** The same for programs, setting by setting. */
export const getConfigParts = () => askJson<JsonObject>("config?format=json");

export const checkConfig = (body: string) => ask("config/check", { method: "POST", body });

export const putConfig = (body: string, version: number) =>
  askJson<Applied>("config", { method: "PUT", body, version });

export const saveConfig = () => ask("config/save", { method: "POST" });

const partPath = (setting: string, entry?: string) =>
  entry === undefined ? `config/${name(setting)}` : `config/${name(setting)}/${name(entry)}`;

export const getPart = (setting: string, entry?: string) => askJson<Json>(partPath(setting, entry));

type Condition = Pick<Options, "version" | "isNew">;

export const putPart = (
  setting: string,
  entry: string | undefined,
  value: Json,
  condition: Condition = {},
) => {
  const body = JSON.stringify(value);
  return askJson<Applied>(partPath(setting, entry), { method: "PUT", body, ...condition });
};

/** The whole config as it would be, or an error that says what is wrong. */
export const tryPart = (
  setting: string,
  entry: string | undefined,
  value: Json,
  isNew: boolean,
) => {
  const body = JSON.stringify(value);
  return askText(`${partPath(setting, entry)}?try`, { method: "PUT", body, isNew });
};

export const deletePart = (setting: string, entry?: string) =>
  askJson<Applied>(partPath(setting, entry), { method: "DELETE" });

// ------------------------------------------------------------------------------------- the history

export const getHistory = () => askJson<Version[]>("history");
export const getVersion = (version: number) => askText(`history/${version}`);
export const returnTo = (version: number) =>
  askJson<Applied>(`history/${version}`, { method: "POST" });
export const getChanges = () => askJson<Change[]>("changes");

// ------------------------------------------------------------------------------------- the servers

export interface ServerChange {
  state?: WantedState;
  weight?: number;
}

const serverPath = (pool: string, address: string) =>
  `pools/${name(pool)}/servers/${name(address)}`;

export const changeServer = (pool: string, address: string, change: ServerChange) =>
  askJson<Applied>(serverPath(pool, address), { method: "PATCH", body: JSON.stringify(change) });

export const addServer = (pool: string, address: string, weight: number) =>
  askJson<Applied>(`pools/${name(pool)}/servers`, {
    method: "POST",
    body: JSON.stringify({ address, weight }),
  });

export const removeServer = (pool: string, address: string) =>
  askJson<Applied>(serverPath(pool, address), { method: "DELETE" });

// --------------------------------------------------------------------------- requests, one by one

export interface CaptureOptions {
  when?: string;
  count: number;
  seconds: number;
}

export async function capture(options: CaptureOptions, signal: AbortSignal): Promise<Captured[]> {
  const body = JSON.stringify(options);
  const text = await askText("capture", { method: "POST", body, signal });
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Captured);
}

export interface Question {
  method: string;
  url: string;
  client?: string;
  headers: Record<string, string>;
}

export const explain = (question: Question) =>
  askText("explain", { method: "POST", body: JSON.stringify(question) });

// ------------------------------------------------------------------------------ tables and caches

export const getTable = (table: string) => askJson<Record<string, string>>(`tables/${name(table)}`);

export const changeTable = (table: string, changes: Record<string, string | null>) =>
  ask(`tables/${name(table)}`, { method: "PATCH", body: JSON.stringify(changes) });

export const purgeCache = (cache: string, what: JsonObject) =>
  askJson<{ purged: number }>(`caches/${name(cache)}/purge`, {
    method: "POST",
    body: JSON.stringify(what),
  });
