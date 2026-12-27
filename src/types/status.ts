/** What `GET /status` of the config API says. */

export enum Role {
  Viewer = "viewer",
  Operator = "operator",
  Admin = "admin",
}

export interface Me {
  /** Nobody has a name at the socket. */
  name: string | null;
  role: Role;
  program: string;
}

export enum ServerState {
  Up = "up",
  /** Nobody has asked it yet. */
  Unproven = "unproven",
  Down = "down",
  /** Several requests in a row failed, so it gets a break. */
  Paused = "paused",
  Drain = "drain",
  Offline = "offline",
  /** A virtual server with `enabled = false`. */
  Off = "off",
}

/** The states that somebody can choose. */
export enum WantedState {
  Enabled = "enabled",
  Drain = "drain",
  Offline = "offline",
}

export interface Server {
  address: string;
  state: ServerState;
  reason?: string | null;
  last_trouble?: { what: string; seconds_ago: number } | null;
  group: number;
  weight: number;
  active: number;
  requests: number;
  failures: number;
  latency_ms: number;
  limit?: number | null;
}

export interface Pool {
  name: string;
  waiting: number;
  sticky_clients: number;
  tls: { connections: number; post_quantum: number } | null;
  servers: Server[];
}

export interface VirtualServer {
  name: string;
  protocol: string;
  listen: string[];
  state: string;
  active: number;
  requests: number;
  refused: number;
}

export interface Certificate {
  name: string;
  hosts: string[];
  issuer: string;
  key: string;
  post_quantum: boolean;
  days_left: number;
  ends_soon: boolean;
}

export interface Tls {
  address: string;
  connections: number;
  post_quantum: number;
  http3: boolean;
}

export interface Cache {
  name: string;
  requests: Record<string, number>;
  entries: number;
  bytes: number;
  entries_on_disk: number;
  bytes_on_disk: number;
}

export interface OtherGateway {
  name: string;
  address: string;
  is_here: boolean;
  seconds: number;
  round_trip_ms: number | null;
  config: number | null;
}

export interface Status {
  config: { version: number; saved: boolean };
  virtual_servers: VirtualServer[];
  pools: Pool[];
  certificates: Certificate[];
  tls: Tls[];
  caches: Cache[];
  cluster?: { name: string; others: OtherGateway[] };
}
