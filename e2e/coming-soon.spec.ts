import { expect, test } from "@playwright/test";
import { resetStore, signIn } from "./helpers";

// Documents and Leave stay parked as coming-soon routes (nav entries commented out for now).
const rooms = [
  // { link: "Calendar Soon", heading: "Calendar", copy: "Shared calendars" },
  { path: "/documents", heading: "Documents", copy: "Policies, templates" },
  { path: "/leave", heading: "Leave", copy: "Time off requests" },
];

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
});

for (const room of rooms) {
  test(`keeps ${room.heading} as coming soon when opened directly`, async ({ page }) => {
    await page.goto(room.path);
    await expect(page.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: room.heading })).toBeVisible();
    await expect(page.getByText(room.copy)).toBeVisible();
  });
}

test("hides Documents and Leave from primary navigation", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link", { name: "Calendar", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: /Documents/ })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: /Leave/ })).toHaveCount(0);
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(0);
});
