import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { Providers } from "@/app";
import { SchemaField } from "@/components/schema-form";
import { shapeOf } from "@/lib/schema";
import type { Json } from "@/types/config";
import type { Schema } from "@/types/schema";

const POOL: Schema = {
  type: "object",
  required: ["servers"],
  properties: {
    servers: {
      type: "array",
      description: "The servers.",
      items: { anyOf: [{ type: "string" }, { $ref: "#/definitions/Server" }] },
    },
    retries: { type: "integer", description: "How often.", default: 2 },
    labels: { type: "object", additionalProperties: { type: "string" } },
  },
  definitions: {
    Server: {
      type: "object",
      required: ["address"],
      properties: { address: { type: "string" }, weight: { type: "integer", default: 1 } },
    },
  },
};

function setup(first: Json) {
  let now = first;
  function Form() {
    const [value, setValue] = useState(first);
    const change = (next: Json) => {
      now = next;
      setValue(next);
    };
    return <SchemaField shape={shapeOf(POOL, POOL)} value={value} onChange={change} label="web" />;
  }
  render(<Form />, { wrapper: Providers });
  return { user: userEvent.setup(), now: () => now };
}

describe("SchemaField", () => {
  it("adds an option with its usual value, and takes it away again", async () => {
    const { user, now } = setup({ servers: [] });
    await user.selectOptions(screen.getByLabelText("Add an option to web"), "retries");
    expect(now()).toEqual({ servers: [], retries: 2 });
    await user.clear(screen.getByLabelText("retries"));
    await user.type(screen.getByLabelText("retries"), "5");
    expect(now()).toEqual({ servers: [], retries: 5 });
    await user.click(screen.getByRole("button", { name: "Remove retries" }));
    expect(now()).toEqual({ servers: [] });
  });

  it("doesn't offer to remove what has to be there", () => {
    setup({ servers: [] });
    expect(screen.queryByRole("button", { name: "Remove servers" })).not.toBeInTheDocument();
  });

  it("keeps the address when a server gets more options", async () => {
    const { user, now } = setup({ servers: ["a:1"] });
    await user.selectOptions(screen.getByLabelText("How servers 1 is written"), "1");
    expect(now()).toEqual({ servers: [{ address: "a:1" }] });
    await user.selectOptions(screen.getByLabelText("Add an option to servers 1"), "weight");
    expect(now()).toEqual({ servers: [{ address: "a:1", weight: 1 }] });
    await user.click(screen.getByRole("button", { name: "Add to servers" }));
    expect(now()).toEqual({ servers: [{ address: "a:1", weight: 1 }, ""] });
  });

  it("asks for a name when an option has names of its own", async () => {
    const { user, now } = setup({ servers: [], labels: {} });
    await user.type(screen.getByLabelText("New name in labels"), "team");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.type(screen.getByLabelText("labels team"), "shop");
    expect(now()).toEqual({ servers: [], labels: { team: "shop" } });
  });
});
