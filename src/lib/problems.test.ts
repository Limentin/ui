import { expect, it } from "vitest";

import { problemsOf, why } from "@/lib/problems";
import { type Server, ServerState, type Status } from "@/types/status";

const server: Server = {
  address: "10.0.0.1:80",
  state: ServerState.Up,
  group: 0,
  weight: 1,
  active: 0,
  requests: 3,
  failures: 1,
  latency_ms: 1,
};

it("says what went wrong last, although the server is up", () => {
  const last_trouble = { what: "Connection refused", seconds_ago: 120 };
  expect(why({ ...server, last_trouble })).toBe("Connection refused, 2 minutes ago");
  expect(why(server)).toBe("");
});

it("prefers the reason why a server is down", () => {
  const last_trouble = { what: "it answered 500", seconds_ago: 1 };
  expect(why({ ...server, reason: "it said 404", last_trouble })).toBe("it said 404");
});

it("warns about a server that just failed a request, but not for ever", () => {
  const kinds = (seconds_ago: number) => {
    const servers = [{ ...server, last_trouble: { what: "Connection refused", seconds_ago } }];
    const pools = [{ name: "app", waiting: 0, sticky_clients: 0, servers }];
    const status = { virtual_servers: [], certificates: [], pools } as unknown as Status;
    return problemsOf(status).map(({ kind }) => kind);
  };
  expect(kinds(3)).toEqual(["trouble"]);
  expect(kinds(3600)).toEqual([]);
});
