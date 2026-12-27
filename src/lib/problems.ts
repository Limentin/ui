import { formatAgo } from "@/lib/format";
import { type Server, ServerState, type Status } from "@/types/status";

export type Problem =
  | { kind: "virtualServer"; name: string }
  | { kind: "server"; pool: string; address: string; reason: string }
  | { kind: "trouble"; pool: string; address: string; reason: string }
  | { kind: "certificate"; name: string; days: number };

/** Later, a server that is up again is no problem any more. */
const RECENT_SECONDS = 60;

/** What somebody should look at, the worst first. */
export function problemsOf(status: Status): Problem[] {
  const isDown = ({ state }: { state: string }) => state === ServerState.Down;
  return [
    ...status.virtual_servers
      .filter(isDown)
      .map(({ name }): Problem => ({ kind: "virtualServer", name })),
    ...status.pools.flatMap(({ name: pool, servers }) =>
      servers.filter(isDown).map((server): Problem => ({
        kind: "server",
        pool,
        address: server.address,
        reason: why(server),
      })),
    ),
    ...status.pools.flatMap(({ name: pool, servers }) =>
      servers
        .filter((server) => !isDown(server) && isInTrouble(server))
        .map((server): Problem => ({
          kind: "trouble",
          pool,
          address: server.address,
          reason: why(server),
        })),
    ),
    ...status.certificates
      .filter(({ ends_soon }) => ends_soon)
      .map(({ name, days_left: days }): Problem => ({ kind: "certificate", name, days })),
  ];
}

function isInTrouble({ state, last_trouble }: Server): boolean {
  return state === ServerState.Paused || (last_trouble?.seconds_ago ?? Infinity) < RECENT_SECONDS;
}

/** Why a server is down, or else what went wrong with it last. */
export function why({ reason, last_trouble: trouble }: Server): string {
  if (reason) return reason;
  return trouble ? `${trouble.what}, ${formatAgo(trouble.seconds_ago)}` : "";
}
