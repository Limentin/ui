import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page, path: string) => {
  await page.goto(process.env.CONSOLE ?? "");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.evaluate((hash) => (window.location.hash = hash), path);
};

test.describe.configure({ mode: "serial" });

test("makes a pool from the form, after showing what changes", async ({ page }) => {
  await open(page, "/pools");
  await page.getByRole("link", { name: "New pool" }).click();
  await page.getByLabel("name", { exact: true }).fill("spare");
  await page.getByRole("button", { name: "Add to servers" }).click();
  await page.getByLabel("servers 1", { exact: true }).fill("127.0.0.1:18593");
  await page.getByLabel("Add an option to spare").selectOption("health");
  await page.getByRole("button", { name: "See what changes" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText('name = "spare"')).toBeVisible();
  await dialog.getByRole("button", { name: "Use it" }).click();
  await expect(page.getByRole("heading", { name: "spare" })).toBeVisible();
  await expect(page.getByText("The config in use isn't in the file yet")).toBeVisible();
});

test("says what is wrong instead of using it", async ({ page }) => {
  await open(page, "/edit/pools/spare");
  await page.getByRole("button", { name: "As JSON" }).click();
  await page.getByLabel("spare", { exact: true }).fill('{ "servers": [], "balancee": "hash" }');
  await page.getByRole("button", { name: "See what changes" }).click();
  await expect(page.getByRole("alert")).toContainText("balancee");
});

test("drains, weighs, adds and removes servers", async ({ page }) => {
  await open(page, "/pools");
  const second = page.getByRole("row", { name: /18592/ });
  await second.getByLabel("State of 127.0.0.1:18592").selectOption("drain");
  await expect(second.getByText("Draining")).toBeVisible();
  await second.getByRole("button", { name: "Weight" }).click();
  await page.getByRole("dialog").getByLabel("Weight").fill("5");
  await page.getByRole("button", { name: "Set the weight" }).click();
  await expect(second.getByRole("cell", { name: "5", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Add a server" }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Address").fill("127.0.0.1:18594");
  await dialog.getByRole("button", { name: "Add a server" }).click();
  await expect(page.getByRole("row", { name: /18594/ })).toBeVisible();
  await page.getByRole("button", { name: "Remove 127.0.0.1:18594" }).click();
  await dialog.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("row", { name: /18594/ })).toBeHidden();
});

test("shows requests as they come, and explains one that nobody sent", async ({ page }) => {
  await open(page, "/traffic");
  await page.getByLabel("Only when").fill("path == '/orders'");
  await page.getByRole("button", { name: "Watch" }).click();
  await expect(page.getByText("Watching…")).toBeVisible();
  // One of them comes after the gateway has begun to watch.
  for (let count = 0; count < 60 && (await page.getByText("Watching…").isVisible()); count += 1) {
    await page.request.get("http://127.0.0.1:18590/orders", { headers: { host: "shop.test" } });
  }
  await page.getByRole("button", { name: "GET shop.test/orders" }).first().click();
  await expect(page.getByText("As it went to the server")).toBeVisible();

  await page.getByLabel("Address").fill("http://shop.test:18590/old");
  await page.getByRole("button", { name: "Explain" }).click();
  await expect(page.getByText(/\/new/)).toBeVisible();
});

test("changes a table", async ({ page }) => {
  await open(page, "/tables");
  await page.getByLabel("Key").fill("/jobs");
  await page.getByLabel("Value").fill("/work");
  await page.getByRole("button", { name: "Set" }).click();
  await expect(page.getByRole("cell", { name: "/jobs", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove /jobs" }).click();
  await expect(page.getByRole("cell", { name: "/jobs", exact: true })).toBeHidden();
});

test("edits the config as text", async ({ page }) => {
  await open(page, "/config");
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("Control+Home");
  await page.keyboard.type("# From the console.\n");
  await page.getByRole("button", { name: "See what changes" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Use it" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText(/In use as version/).first()).toBeVisible();

  await editor.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\nwrong = 1\n");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("alert")).toContainText("unknown field `wrong`");
});

test("goes back to an older config, and saves it", async ({ page }) => {
  await open(page, "/history");
  await page.getByRole("button", { name: "What changed" }).first().click();
  await expect(page.getByRole("region").getByText("# From the console.")).toBeVisible();
  await page.getByRole("button", { name: "Go back to it" }).last().click();
  await page.getByRole("dialog").getByRole("button", { name: "Go back to it" }).click();
  await expect(page.getByText(/In use as version/).first()).toBeVisible();
  await page.evaluate(() => (window.location.hash = "/pools"));
  await expect(page.getByRole("heading", { name: "web" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "spare" })).toBeHidden();
});

test("lets a team in with keys, and a viewer only look", async ({ page }) => {
  await page.goto("http://127.0.0.1:18589/");
  await page.getByLabel("API key").fill(process.env.VIEWER_KEY ?? "");
  await page.getByRole("button", { name: "Open the console" }).click();
  await expect(page.getByText("vera, may look")).toBeVisible();
  await page.getByRole("link", { name: "Pools" }).click();
  await expect(page.getByRole("heading", { name: "web" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add a server" })).toBeHidden();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByLabel("servers 1", { exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "See what changes" })).toBeHidden();
});
