import { describe, expect, it } from "vitest";

import { emptyValue, shapeFor, shapeOf } from "@/lib/schema";
import type { Schema } from "@/types/schema";

const ROOT: Schema = {
  definitions: {
    Pool: {
      type: "object",
      required: ["name", "servers"],
      properties: {
        name: { type: "string", description: "Its name." },
        servers: {
          type: "array",
          items: { anyOf: [{ type: "string" }, { $ref: "#/definitions/Server" }] },
        },
        balance: { type: "string", enum: ["round-robin", "hash"], default: "round-robin" },
        queue: { description: "Lets requests wait.", allOf: [{ $ref: "#/definitions/Queue" }] },
      },
    },
    Server: { type: "object", properties: { address: { type: "string" } }, required: ["address"] },
    Queue: { type: "object", properties: { length: { type: "integer" } }, required: ["length"] },
    Headers: { type: "object", additionalProperties: { type: "string" } },
  },
};

const pool = shapeOf({ $ref: "#/definitions/Pool" }, ROOT);
const option = (name: string) => {
  if (pool.kind !== "table") throw new Error("a pool is a table");
  const found = pool.options.find((one) => one.name === name);
  if (!found) throw new Error(`there is no ${name}`);
  return found;
};

describe("shapeOf", () => {
  it("follows references to the options of a table", () => {
    expect(option("name")).toMatchObject({ about: "Its name.", isRequired: true });
    expect(option("queue").about).toBe("Lets requests wait.");
    expect(option("queue").shape()).toMatchObject({ kind: "table" });
  });

  it("knows words, lists and maps", () => {
    expect(option("balance").shape()).toEqual({ kind: "words", words: ["round-robin", "hash"] });
    expect(option("servers").shape()).toMatchObject({ kind: "list", items: { kind: "either" } });
    const headers = shapeOf({ $ref: "#/definitions/Headers" }, ROOT);
    expect(headers).toEqual({ kind: "map", values: { kind: "text" } });
  });
});

describe("shapeFor", () => {
  it("finds the way in which a value is written", () => {
    const servers = option("servers").shape();
    if (servers.kind !== "list" || servers.items.kind !== "either") throw new Error("no list");
    expect(shapeFor("a:1", servers.items.shapes)?.kind).toBe("text");
    expect(shapeFor({ address: "a:1" }, servers.items.shapes)?.kind).toBe("table");
  });
});

describe("emptyValue", () => {
  it("begins with what has to be there", () => {
    expect(emptyValue(pool)).toEqual({ name: "", servers: [] });
    expect(emptyValue(option("queue").shape())).toEqual({ length: 1 });
  });
});
