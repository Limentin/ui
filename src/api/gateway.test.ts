import { afterEach, expect, it, vi } from "vitest";

import { getConfig } from "@/api/gateway";

afterEach(() => vi.unstubAllGlobals());

it.each(['"3"', 'W/"3"'])("knows the version of a config from %s", async (etag) => {
  vi.stubGlobal("fetch", async () => new Response("a = 1", { headers: { etag } }));
  expect(await getConfig()).toEqual({ text: "a = 1", version: 3 });
});
