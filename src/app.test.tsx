import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { takeKeyFromAddress } from "@/api/client";
import { App } from "@/app";
import { Role, ServerState, type Status } from "@/types/status";

const STATUS: Status = {
  config: { version: 3, saved: false },
  virtual_servers: [],
  pools: [
    {
      name: "web",
      waiting: 0,
      sticky_clients: 0,
      tls: null,
      servers: [
        {
          address: "10.0.0.1:80",
          state: ServerState.Down,
          reason: "it said 500",
          group: 0,
          weight: 1,
          active: 0,
          requests: 5,
          failures: 5,
          latency_ms: 1,
        },
      ],
    },
  ],
  certificates: [],
  tls: [],
  caches: [],
};

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });

/** A gateway that lets in who has the key `right`. */
function gateway(role: Role) {
  const answer = vi.fn(async (path: string, { headers }: { headers: Headers }) => {
    if (headers.get("X-API-Key") !== "right") return json({ error: "who are you?" }, 401);
    if (path === "./api/me") return json({ name: "vera", role, program: "1.0.0" });
    if (path === "./api/status") return json(STATUS);
    return json({ error: "there is nothing here" }, 404);
  });
  vi.stubGlobal("fetch", answer);
}

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  window.location.hash = "";
});

it("asks for a key, and says no to a wrong one", async () => {
  gateway(Role.Admin);
  const user = userEvent.setup();
  render(<App />);
  await user.type(await screen.findByLabelText("API key"), "wrong");
  await user.click(screen.getByRole("button", { name: "Open the console" }));
  await user.clear(await screen.findByLabelText("API key"));
  await user.type(screen.getByLabelText("API key"), "right");
  await user.click(screen.getByRole("button", { name: "Open the console" }));
  expect(await screen.findByText(/10.0.0.1:80 in the pool web is down/)).toBeInTheDocument();
});

it("takes the key out of the address", async () => {
  gateway(Role.Admin);
  window.location.hash = "#key=right";
  takeKeyFromAddress();
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
  expect(window.location.hash).toBe("#/");
});

it.each([
  [Role.Viewer, 0, 0],
  [Role.Operator, 1, 0],
  [Role.Admin, 1, 1],
])("offers a %s only what is allowed", async (role, states, saves) => {
  gateway(role);
  window.location.hash = "#key=right";
  takeKeyFromAddress();
  window.location.hash = "#/pools";
  render(<App />);
  expect(await screen.findByText("it said 500")).toBeInTheDocument();
  expect(screen.queryAllByLabelText("State of 10.0.0.1:80")).toHaveLength(states);
  expect(screen.queryAllByRole("button", { name: "Save it" })).toHaveLength(saves);
});
