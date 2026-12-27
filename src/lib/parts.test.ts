import { describe, expect, it } from "vitest";

import { editPath, nameOf, settingsOf, titleOf } from "@/lib/parts";
import type { Schema } from "@/types/schema";

const entry = (key: string): Schema => ({
  type: "array",
  items: { type: "object", required: [key], properties: { [key]: { type: "string" } } },
});
const SCHEMA: Schema = {
  type: "object",
  properties: {
    pools: entry("name"),
    listeners: entry("address"),
    access_logs: entry("file"),
    limits: { type: "object", properties: { body: { type: "integer" } } },
  },
};
const [pools, listeners, logs, limits] = settingsOf(SCHEMA);

describe("settingsOf", () => {
  it("knows which lists have entries with a name", () => {
    expect([pools, listeners, logs, limits].map((one) => one?.key)).toEqual([
      "name",
      "address",
      null,
      null,
    ]);
  });
});

it("calls entries what the config API calls them", () => {
  if (!pools || !listeners || !limits) throw new Error("they are there");
  expect(nameOf(pools, { name: "web" })).toBe("web");
  expect(nameOf(listeners, { address: "0.0.0.0:53", protocol: "udp" })).toBe("udp:0.0.0.0:53");
  expect(nameOf(limits, { body: 1 })).toBe("");
});

it("makes addresses and titles", () => {
  expect(editPath("listeners", "udp:[::]:53")).toBe("/edit/listeners/udp%3A%5B%3A%3A%5D%3A53");
  expect(editPath("limits")).toBe("/edit/limits");
  expect(titleOf("virtual_servers")).toBe("Virtual servers");
  expect(titleOf("api_keys")).toBe("API keys");
});
