/** One of the last configs, as `GET /history` lists them. */
export interface Version {
  version: number;
  from: string;
  seconds_ago: number;
}

/** A line of the change log. */
export interface Change {
  at: string;
  gateway: string;
  who: string;
  role: string;
  from: string;
  did: string;
  with?: string;
  refused?: string;
  config: number;
}

/** What the gateway says after a change. */
export interface Applied {
  version: number;
  /** What only a restart can change. */
  notes: string[];
}

/** One request, as `POST /capture` writes it down. */
export interface Captured {
  id: string;
  client: string;
  virtual_server: string;
  route: string | null;
  request: Message & { method: string; host: string; path: string; query: string | null };
  to_backend: (Message & { path: string }) | null;
  answer: (Message & { status: number; server: string | null }) | null;
  milliseconds: number;
}

interface Message {
  headers: Record<string, string>;
  body?: string | null;
}

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = Record<string, Json>;
