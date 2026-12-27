import { expect, it } from "vitest";

import { summaryOf } from "@/lib/summary";

it("begins with what tells an entry apart, and names the rest", () => {
  expect(summaryOf({ path: "/api", pool: "web" })).toBe("/api, pool: web");
  expect(summaryOf({ limit: "each-client" })).toBe("limit: each-client");
  expect(summaryOf({ when: "status >= 500", respond: { status: 503 } })).toBe(
    "status >= 500, respond",
  );
  expect(summaryOf({ path: "" })).toBe("");
});
