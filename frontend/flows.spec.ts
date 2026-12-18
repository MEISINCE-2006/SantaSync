import { test, expect, type Page } from "@playwright/test";
function controls(page: Page) {
  const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click(),
    link = (name: string) =>
      page.getByRole("link", { name, exact: true }).first().click(),
    fill = (name: string, v: string) =>
      page.locator('[name="' + name + '"]').fill(v),
    see = (v: string) =>
      expect(
        page.getByText(v, { exact: false }).filter({ visible: true }).first(),
      ).toBeVisible();
  return { click, link, fill, see };
}
async function login(page: Page) {
  await page.goto("/login");
  const { click, fill, see } = controls(page);
  await fill("password", "Winter123!");
  await click("Login");
  await see("Welcome, Aarav");
}
test("registration and mobile theme", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  const { click, link, fill, see } = controls(page);
  await click("Switch theme");
  await expect(page.locator("html")).toHaveClass("dark");
  await click("Switch theme");
  await link("Login");
  await link("Create account");
  for (const [k, v] of Object.entries({
    name: "Mira Rao",
    city: "Pune",
    email: "mira@example.com",
    password: "Winter123!",
    confirm: "Winter123!",
  }))
    await fill(k, v);
  await click("Create account");
  await fill("code", "123456");
  await click("Verify email");
  await fill("password", "Winter123!");
  await click("Login");
  await see("Welcome, Mira");
  await see("Studio Christmas");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("organizer draw, restrictions and recovery", async ({ page }) => {
  await login(page);
  const { click, link, see } = controls(page);
  await page.getByText("Coffee club", { exact: true }).click();
  await link("Restrictions");
  await page.locator("select").first().selectOption("2");
  await page.locator("select").last().selectOption("3");
  await click("Add restriction");
  await see("Isha Das → Neel Kumar");
  await link("Overview");
  await page.getByLabel("Simulate impossible draw").check();
  await click("Generate draw");
  await click("Confirm");
  await see("No valid draw");
  await page.getByLabel("Simulate impossible draw").uncheck();
  await click("Generate draw");
  await click("Confirm");
  await see("DRAW COMPLETE");
  await page.locator(".tabs").getByText("My Assignment").click();
  await click("Reveal My Recipient");
  await see("Stoneware mug");
  await link("Dashboard");
  await page.getByText("Studio Christmas", { exact: true }).click();
  await link("Participants");
  await page
    .getByLabel("Mock recovery outcome")
    .selectOption("Purchased gift conflict");
  await click("Review withdrawal");
  await click("Confirm");
  await see("Removal paused");
  await page
    .getByLabel("Mock recovery outcome")
    .selectOption("Recovery successful");
  await click("Review withdrawal");
  await click("Confirm");
  await see("5 active participants");
  await link("Event Settings");
  await fillSettings();
  async function fillSettings() {
    await page.locator('[name="instructions"]').fill("Bring a card");
    await click("Save event settings");
    await see("Event settings saved");
    await link("Overview");
    await see("Bring a card");
  }
});
test("create, join and participant privacy", async ({ page }) => {
  await login(page);
  const { click, link, fill, see } = controls(page);
  await link("Create Exchange");
  await fill("name", "New group");
  await fill("date", "2099-12-25");
  await fill("deadline", "2099-12-21");
  await click("Continue");
  await click("Continue");
  await click("Create event");
  await see("Exchange created!");
  await link("Join Exchange");
  for (const [code, message] of [
    ["FULL", "is full"],
    ["EXPIRED", "expired"],
    ["BAD", "Invalid invitation"],
    ["TEAM", "Already a member"],
    ["SNOW", "Winter book club"],
  ]) {
    await page.getByLabel("Invitation code").fill(code);
    await click("Preview exchange");
    await see(message);
  }
  await click("Join exchange");
  await see("Request withdrawal");
  await expect(page.getByText("Organizer controls")).toHaveCount(0);
  await page.locator(".tabs").getByText("My Wishlist").click();
  await click("Add item");
  await fill("name", "Lamp");
  await fill("price", "2000");
  await click("Save item");
  await see("Over budget");
  await link("Dashboard");
  await page.getByText("Family festivities", { exact: true }).click();
  await link("Gift Progress");
  await click("2. Purchased");
  await click("Update gift status");
  await see("Gift status updated");
});

test("real Axios client retries reads and clears expired session", async ({
  page,
}) => {
  await page.route("**/src/auth.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: 'export const mock=false;export const auth={profile:async()=>({name:"Test User"}),token:async()=>"test-token",logout:async()=>{}}',
    }),
  );
  await page.route("**/api/notifications", (route) =>
    route.fulfill({ json: [] }),
  );
  let attempts = 0;
  await page.route("**/api/events", (route) => {
    expect(route.request().headers().authorization).toBe("Bearer test-token");
    attempts++;
    return route.fulfill({
      status: attempts === 1 ? 503 : attempts === 2 ? 403 : 401,
      json: {},
    });
  });
  await page.goto("/dashboard");
  await expect(page.getByRole("alert")).toContainText("Access denied");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page).toHaveURL(/login/);
  expect(attempts).toBe(3);
});
test("account recovery, notification controls and withdrawal", async ({
  page,
}) => {
  const { click, link, fill, see } = controls(page);
  await page.goto("/login");
  await link("Forgot password?");
  await fill("email", "demo@example.com");
  await click("Send reset code");
  await fill("code", "123456");
  await fill("password", "NewWinter123!");
  await fill("confirm", "NewWinter123!");
  await click("Reset password");
  await fill("password", "NewWinter123!");
  await click("Login");
  await link("Notifications");
  await click("Mark all as read");
  await expect(
    page.getByRole("button", { name: "Mark read", exact: true }),
  ).toHaveCount(0);
  await link("Settings");
  await fill("city", "Surat");
  await click("Save profile");
  await see("Profile saved");
  await link("Dashboard");
  await page.getByText("Family festivities", { exact: true }).click();
  await fill("reason", "Visiting family");
  await click("Request withdrawal");
  await see("Withdrawal pending");
});
test("draw and dropout requests are never automatically repeated", async ({
  page,
}) => {
  await page.route("**/src/auth.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: 'export const mock=false;export const auth={profile:async()=>null,token:async()=>"test-token"}',
    }),
  );
  const calls: string[] = [];
  await page.route("**/api/events/test/*", (route) => {
    calls.push(
      route.request().method() + " " + new URL(route.request().url()).pathname,
    );
    return route.fulfill({ status: 503, json: { message: "Try later" } });
  });
  await page.goto("/");
  await page.evaluate(async () => {
    const modulePath = "/src/api.ts";
    const { api } = await import(modulePath);
    await Promise.allSettled([
      api.draw("test", false),
      api.dropout("test", { memberId: "x" }),
    ]);
  });
  expect(calls.sort()).toEqual([
    "POST /api/events/test/draw",
    "POST /api/events/test/dropout",
  ]);
});
