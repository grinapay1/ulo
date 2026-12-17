import { expect, test } from "@playwright/test";
import { accounts, resetStore, signIn, signOut } from "./helpers";

test.beforeEach(async ({ page }) => {
  resetStore();
  await signIn(page);
});

test("opens the active calendar from primary nav", async ({ page }) => {
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Calendar", exact: true }).click();
  await expect(page).toHaveURL(/\/calendar/);
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Task due dates for the house/)).toBeVisible();
  await expect(page.getByText("Urgent", { exact: true })).toBeVisible();
});

test("shows priority legend and day details for due tasks", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await expect(page.getByText("Urgent", { exact: true })).toBeVisible();
  await expect(page.getByText("High", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Your upcoming/i })).toBeVisible();

  // Click a day that has the urgent field-expense task (relative seed: +1 day).
  const urgentDay = page.locator(".ulo-daypicker button").filter({ has: page.locator(".bg-red-600") }).first();
  await urgentDay.click();
  await expect(page.getByText("Reconcile field expense claims").first()).toBeVisible();
  await expect(page.getByText("urgent").first()).toBeVisible();
});

test("staff can open calendar and see assigned upcoming work", async ({ page }) => {
  await signOut(page);
  await signIn(page, accounts.staff.email, accounts.staff.password);
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Calendar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your upcoming" })).toBeVisible();
  await expect(page.getByText("Prepare weekly staff briefing").first()).toBeVisible();
});

test("mobile calendar switches between month and agenda", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calendar");
  await expect(page.getByRole("tab", { name: "Month" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Agenda" })).toBeVisible();
  await page.getByRole("tab", { name: "Agenda" }).click();
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await page.getByRole("tab", { name: "Month" }).click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your upcoming" })).toBeVisible();
});
